export interface MediaCategory {
  id: number;
  type: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  iconUrl: string | null;
}

export interface MediaContent {
  id: number;
  categoryId: number | null;
  categoryName?: string | null;
  title: string;
  textEs: string | null;
  textEmb: string | null;
  sortOrder: number;
  isActive: boolean;
  imageUrl: string | null;
  audioEsUrl: string | null;
  audioEmbUrl: string | null;
}
