import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import { unified } from "@astrojs/markdown-remark";
import { remarkMermaid } from "./src/lib/remark-mermaid.mjs";
import { rehypeHeadingIds } from "./src/lib/rehype-heading-ids.mjs";
import { rehypeExternalLinks } from "./src/lib/rehype-external-links.mjs";
import { rm } from "node:fs/promises";
import { privateCourses } from "./src/lib/private-courses.mjs";
import { buildCorpus } from "./scripts/build-corpus.mjs";

export default defineConfig({
  output: "static",
  adapter: node({ mode: "standalone" }),
  // Le projet mini-framework est sorti du cours POO en novembre 2026
  redirects: Object.fromEntries(
    ["2-etat", "3-composants", "4-signaux", "5-nettoyage", "6-injection", "7-bilan"].map((page) => [
      `/poo-patterns-frameworks/08-${page}`,
      `/mini-framework/0${page}/`,
    ]),
  ),
  integrations: [{
    // En dev, l'index de recherche et de l'assistant suit les cours : il est reconstruit
    // au démarrage puis à chaque Markdown enregistré dans src/cours/.
    name: "rag-corpus",
    hooks: {
      "astro:server:setup": ({ server, logger }) => {
        const rebuild = () => {
          try {
            const { chunks } = buildCorpus();
            logger.info(`Index RAG reconstruit (${chunks} passages)`);
          } catch (err) {
            logger.error(`Index RAG : ${err.message}`);
          }
        };
        let timer;
        const onChange = (file) => {
          if (!file.includes("/src/cours/") || !file.endsWith(".md")) return;
          clearTimeout(timer);
          timer = setTimeout(rebuild, 300);
        };
        server.watcher.on("change", onChange).on("add", onChange).on("unlink", onChange);
        rebuild();
      },
    },
  }, {
    name: "private-course-resources",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        for (const id of privateCourses) {
          await rm(new URL(`ressources/${id}/`, dir), { recursive: true, force: true });
        }
      },
    },
  }],
  markdown: {
    processor: unified({ remarkPlugins: [remarkMermaid], rehypePlugins: [rehypeHeadingIds, rehypeExternalLinks] }),
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
    },
  },
});
