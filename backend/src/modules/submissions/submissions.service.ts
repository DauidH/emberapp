import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { SubmissionStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { DriveService } from '../../integrations/google-drive/drive.service';
import { ClassesService } from '../classes/classes.service';
import { ROLES, isAdminRole } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';
import { GradeSubmissionDto, CommentSubmissionDto } from './dto/submission.dto';

const submissionInclude = {
  student: { select: { id: true, name: true, email: true } },
  guide: { select: { id: true, title: true, categoryId: true } },
  grade: true,
  comments: {
    include: {
      author: { select: { id: true, name: true, role: { select: { name: true } } } },
    },
    orderBy: { createdAt: 'asc' as const },
  },
};

@Injectable()
export class SubmissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly drive: DriveService,
    private readonly classes: ClassesService,
  ) {}

  async submit(
    guideId: number,
    file: Express.Multer.File,
    actor: AuthUser,
  ) {
    if (actor.role !== ROLES.STUDENT) {
      throw new ForbiddenException('Solo estudiantes pueden entregar guías');
    }

    const guide = await this.prisma.guide.findFirst({
      where: { id: guideId, isActive: true },
      include: { category: true },
    });
    if (!guide) throw new NotFoundException('Guía no encontrada');

    const allowedCategories = await this.classes.getGuideCategoryIdsForStudent(
      actor.id,
    );
    if (!allowedCategories.includes(guide.categoryId)) {
      throw new ForbiddenException('No tienes acceso a esta guía');
    }

    const submissionsFolder = guide.category.driveSubmissionsFolderId;
    if (!submissionsFolder) {
      throw new BadRequestException(
        'La categoría no tiene carpeta de respuestas configurada',
      );
    }

    const lastAttempt = await this.prisma.submission.findFirst({
      where: { guideId, studentId: actor.id },
      orderBy: { attemptNumber: 'desc' },
    });
    const attemptNumber = (lastAttempt?.attemptNumber ?? 0) + 1;

    const safeName = actor.email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '_');
    const date = new Date().toISOString().slice(0, 10);
    const ext = file.originalname.includes('.')
      ? file.originalname.slice(file.originalname.lastIndexOf('.'))
      : '';
    const driveFileName = `${guide.title}__${safeName}__${date}__intento${attemptNumber}${ext}`;

    const uploaded = await this.drive.uploadFile(
      submissionsFolder,
      driveFileName,
      file.mimetype,
      file.buffer,
    );

    const submission = await this.prisma.submission.create({
      data: {
        guideId,
        studentId: actor.id,
        attemptNumber,
        driveFileId: uploaded.id,
        fileName: uploaded.name,
        mimeType: uploaded.mimeType,
        webViewLink: uploaded.webViewLink ?? null,
        status: SubmissionStatus.submitted,
      },
      include: submissionInclude,
    });

    return { data: this.serialize(submission) };
  }

  async listMine(actor: AuthUser) {
    const submissions = await this.prisma.submission.findMany({
      where: { studentId: actor.id },
      orderBy: { submittedAt: 'desc' },
      include: submissionInclude,
    });
    return { data: submissions.map((s) => this.serialize(s)) };
  }

  async listByGuide(guideId: number, actor: AuthUser) {
    await this.assertCanGradeGuide(guideId, actor);

    const submissions = await this.prisma.submission.findMany({
      where: { guideId },
      orderBy: { submittedAt: 'desc' },
      include: submissionInclude,
    });

    return { data: submissions.map((s) => this.serialize(s)) };
  }

  async findOne(id: number, actor: AuthUser) {
    const submission = await this.prisma.submission.findUnique({
      where: { id },
      include: submissionInclude,
    });
    if (!submission) throw new NotFoundException('Entrega no encontrada');

    await this.assertCanViewSubmission(submission, actor);
    return { data: this.serialize(submission) };
  }

  async grade(id: number, dto: GradeSubmissionDto, actor: AuthUser) {
    const submission = await this.prisma.submission.findUnique({
      where: { id },
      include: { guide: true },
    });
    if (!submission) throw new NotFoundException('Entrega no encontrada');

    await this.assertCanGradeStudent(submission.studentId, actor);

    const grade = await this.prisma.grade.upsert({
      where: { submissionId: id },
      create: {
        submissionId: id,
        teacherId: actor.id,
        score: dto.score,
        maxScore: dto.maxScore ?? 100,
      },
      update: {
        score: dto.score,
        maxScore: dto.maxScore ?? 100,
        teacherId: actor.id,
        gradedAt: new Date(),
      },
    });

    await this.prisma.submission.update({
      where: { id },
      data: { status: SubmissionStatus.graded },
    });

    return { data: grade };
  }

  async addComment(id: number, dto: CommentSubmissionDto, actor: AuthUser) {
    const submission = await this.prisma.submission.findUnique({
      where: { id },
    });
    if (!submission) throw new NotFoundException('Entrega no encontrada');

    await this.assertCanViewSubmission(submission, actor);

    const comment = await this.prisma.submissionComment.create({
      data: {
        submissionId: id,
        authorId: actor.id,
        body: dto.body,
      },
      include: {
        author: { select: { id: true, name: true } },
      },
    });

    return { data: comment };
  }

  async listComments(id: number, actor: AuthUser) {
    const submission = await this.prisma.submission.findUnique({
      where: { id },
    });
    if (!submission) throw new NotFoundException('Entrega no encontrada');
    await this.assertCanViewSubmission(submission, actor);

    const comments = await this.prisma.submissionComment.findMany({
      where: { submissionId: id },
      orderBy: { createdAt: 'asc' },
      include: {
        author: { select: { id: true, name: true } },
      },
    });

    return { data: comments };
  }

  private async assertCanGradeGuide(guideId: number, actor: AuthUser) {
    if (isAdminRole(actor.role)) return;
    if (actor.role !== ROLES.TEACHER) {
      throw new ForbiddenException('Sin permiso');
    }
  }

  private async assertCanGradeStudent(studentId: number, actor: AuthUser) {
    if (isAdminRole(actor.role)) return;
    if (actor.role === ROLES.TEACHER) {
      const ok = await this.classes.isTeacherOfStudent(actor.id, studentId);
      if (!ok) throw new ForbiddenException('El estudiante no está en tu clase');
      return;
    }
    throw new ForbiddenException('Sin permiso');
  }

  private async assertCanViewSubmission(
    submission: { studentId: number },
    actor: AuthUser,
  ) {
    if (isAdminRole(actor.role)) return;
    if (actor.role === ROLES.STUDENT && actor.id === submission.studentId) {
      return;
    }
    if (actor.role === ROLES.TEACHER) {
      const ok = await this.classes.isTeacherOfStudent(
        actor.id,
        submission.studentId,
      );
      if (ok) return;
    }
    throw new ForbiddenException('Sin acceso a esta entrega');
  }

  private serialize(submission: {
    id: number;
    guideId: number;
    studentId: number;
    attemptNumber: number;
    driveFileId: string | null;
    fileName: string | null;
    mimeType: string | null;
    webViewLink: string | null;
    status: SubmissionStatus;
    submittedAt: Date;
    student?: { id: number; name: string; email: string };
    guide?: { id: number; title: string; categoryId: number };
    grade?: { score: unknown; maxScore: unknown; gradedAt: Date } | null;
    comments?: Array<{
      id: number;
      body: string;
      createdAt: Date;
      author: { id: number; name: string };
    }>;
  }) {
    return {
      id: submission.id,
      guideId: submission.guideId,
      guideTitle: submission.guide?.title,
      studentId: submission.studentId,
      studentName: submission.student?.name,
      attemptNumber: submission.attemptNumber,
      driveFileId: submission.driveFileId,
      fileName: submission.fileName,
      mimeType: submission.mimeType,
      webViewLink: submission.webViewLink,
      status: submission.status,
      submittedAt: submission.submittedAt,
      grade: submission.grade
        ? {
            score: Number(submission.grade.score),
            maxScore: Number(submission.grade.maxScore),
            gradedAt: submission.grade.gradedAt,
          }
        : null,
      comments: submission.comments?.map((c) => ({
        id: c.id,
        body: c.body,
        createdAt: c.createdAt,
        author: c.author,
      })),
    };
  }
}
