import { redirect } from 'next/navigation';

// Preserve old bookmarks while keeping courses outside the artist experience.
export default function SchoolPage() {
  redirect('https://www.belentani.es/aula/');
}
