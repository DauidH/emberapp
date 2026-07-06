export interface Category {
  id: number;
  type: string;
  name: string;
  nameEmb: string | null;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  iconUrl: string | null;
}

export interface Word {
  id: number;
  categoryId: number;
  categoryName?: string;
  textEs: string;
  textEmb: string;
  sortOrder: number;
  isActive: boolean;
  imageUrl: string | null;
  audioEsUrl: string | null;
  audioEmbUrl: string | null;
}
