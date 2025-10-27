export interface Product {
  name: string;
  description?: string;
  imageUrl: string;
  price: number;
}

export interface Category {
  name: string;
  items: Product[];
}

export interface Shop {
  name: string;
  receiverId: number;
  categories: Category[];
}
