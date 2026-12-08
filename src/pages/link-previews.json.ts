import { getCourses, intro } from "../lib/courses";
import { pageUrl } from "../lib/urls";
import external from "../data/link-previews.json";

export async function GET() {
  const { all, listed } = await getCourses();
  const pages = import.meta.env.DEV ? all : listed;
  const entries = Object.fromEntries(
    pages.map((page) => [
      pageUrl(page.id),
      { title: page.data.title, description: intro(page.body).slice(0, 320) },
    ]),
  );
  return Response.json({ ...external, ...entries });
}
