/**
 * Seed inicial de EmberApp.
 * Inserta roles, superadmin (oculto) y settings por defecto.
 * Los valores sensibles vienen de variables de entorno, no del código.
 */
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const ROLES = [
  { name: 'superadmin', description: 'Dueño absoluto del sistema (oculto)' },
  { name: 'admin', description: 'Administrador con control total funcional' },
  { name: 'teacher', description: 'Docente: clases, guías y calificaciones' },
  { name: 'student', description: 'Estudiante: consume contenido y entrega actividades' },
] as const;

const DEFAULT_SETTINGS = [
  { key: 'app.name', value: 'EmberApp', description: 'Nombre de la aplicación' },
  { key: 'app.locale', value: 'es', description: 'Idioma principal de la UI' },
] as const;

async function main() {
  for (const role of ROLES) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

  for (const setting of DEFAULT_SETTINGS) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: { description: setting.description },
      create: setting,
    });
  }

  const superadminEmail = process.env.SUPERADMIN_EMAIL;
  const superadminPassword = process.env.SUPERADMIN_PASSWORD;

  if (superadminEmail && superadminPassword) {
    const superadminRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'superadmin' },
    });
    const passwordHash = await argon2.hash(superadminPassword);

    await prisma.user.upsert({
      where: { email: superadminEmail },
      update: {
        name: 'Superadministrador',
        roleId: superadminRole.id,
        passwordHash,
        isActive: true,
      },
      create: {
        email: superadminEmail,
        name: 'Superadministrador',
        roleId: superadminRole.id,
        passwordHash,
        isActive: true,
      },
    });

    console.log(`Superadmin listo: ${superadminEmail}`);
  } else {
    console.warn('SUPERADMIN_EMAIL/PASSWORD no definidos; se omitió el superadmin.');
  }

  console.log('Seed completado.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
