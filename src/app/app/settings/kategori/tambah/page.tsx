import { hasAnyCategory } from "@/services/category.service";
import AddCategoryForm from "./_components/AddCategoryForm";

export default async function TambahKategoriPage() {
  const hasAny = await hasAnyCategory();

  return <AddCategoryForm hasAnyCategory={hasAny} />;
}
