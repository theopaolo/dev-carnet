---
title: "MCP : Model Context Protocol"
order: 10
niveau: approfondissement
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
---

# MCP : Model Context Protocol

**Question du chapitre : comment le protocole MCP permet-il à un harness de découvrir et d'appeler des outils externes sans réécrire un connecteur par service, et quand vaut-il mieux s'en passer ?**

Avant le **Model Context Protocol** (**MCP**), publié par Anthropic en novembre 2024 et confié à l'Agentic AI Foundation en décembre 2025, brancher un agent de code sur un outil de tickets, une base de documentation ou un navigateur obligeait chaque application d'IA à écrire son propre connecteur. MCP standardise cet échange : un serveur expose ses outils, ses données et ses modèles de prompts selon un contrat commun, que n'importe quel harness compatible peut découvrir et interroger.

## Pourquoi un protocole, et quand s'en passer

Sans protocole partagé, connecter 5 applications d'IA à 10 services externes impose en théorie 50 intégrations spécifiques. Avec MCP, chaque application implémente un client une fois et chaque service expose un serveur une fois : 5 + 10 = 15 implémentations au lieu de 50. Le protocole ne supprime pas la gestion des permissions, des versions ni des particularités métier de chaque service, mais il unifie la plomberie.

MCP n'est pourtant pas obligatoire. Si un service dispose déjà d'une CLI claire ou d'une API simple, un agent doté d'un shell peut l'appeler directement : exécuter `gh pr list` ne demande aucun serveur MCP. Le protocole prend son sens lorsque tu veux partager un connecteur entre plusieurs harnesses ou exposer un service qui n'a pas d'interface en ligne de commande.

Il faut aussi compter son coût en contexte. Chaque outil MCP ajouté expose son nom, sa description et son schéma JSON au modèle : sans chargement différé, une session reliée à 126 outils MCP peut consommer plus de 62 000 tokens avant même le premier message (voir [le context engineering](/agentic-coding/05-context-engineering/#ce-qui-occupe-la-fenetre-avant-le-premier-message)).

## Hôte, client et serveur

L'architecture MCP sépare trois composants. L'**hôte** (*host*) est ton harness : il porte la boucle de l'agent, choisit le contexte envoyé au modèle et applique les autorisations. Le **client MCP**, créé par l'hôte (un client par serveur), gère le transport et le dialogue JSON-RPC. Le **serveur MCP** expose ses capacités et exécute concrètement l'accès au service ou aux fichiers.

```mermaid
flowchart LR
    accTitle: Architecture MCP
    accDescr: L'hôte contient la boucle, le contrôle des autorisations et un client par serveur.
    U["Utilisateur"] --> H
    subgraph H["Hôte : ton harness"]
        L["Boucle de l'agent"]:::accent
        P["Contrôle des autorisations"]
        C1["Client MCP A"]
        C2["Client MCP B"]
        L --> P
        P --> C1
        P --> C2
    end
    L <--> M["Modèle"]
    C1 <-->|"JSON-RPC"| S1["Serveur MCP local"]
    C2 <-->|"JSON-RPC"| S2["Serveur MCP distant"]
    S1 --> F["Fichiers autorisés"]:::store
    S2 --> A["API du service"]:::store
```

Le modèle ne parle jamais directement au serveur MCP : il propose un appel d'outil, le harness valide l'autorisation, le client MCP transmet l'appel au serveur et le harness reconvertit le résultat au format attendu par l'API du modèle.

## Les trois primitives MCP

Un serveur MCP expose trois types de capacités, chacune déclenchée par un acteur différent. Seul l'outil est choisi par le modèle pendant la boucle, c'est donc lui que les permissions du harness filtrent.

| Primitive | Usage principal | Qui la déclenche | Méthodes |
| --- | --- | --- | --- |
| Outil (*tool*) | Exécuter un calcul, une recherche ou une action | Le modèle propose, l'hôte contrôle | `tools/list`, `tools/call` |
| Ressource (*resource*) | Fournir un contenu identifié par une URI | L'application choisit quoi charger | `resources/list`, `resources/read` |
| Prompt | Fournir un modèle de messages réutilisable | L'utilisateur le sélectionne | `prompts/list`, `prompts/get` |

Un outil déclare un nom, une description, un `inputSchema` (et parfois un `outputSchema`) en JSON Schema. Il retourne des blocs dans `content` et éventuellement un `structuredContent` conforme au schéma de sortie :

```json
{
  "content": [{ "type": "text", "text": "{\"count\":3}" }],
  "structuredContent": { "count": 3 },
  "isError": false
}
```

Les annotations comme `readOnlyHint`, `destructiveHint`, `idempotentHint` ou `openWorldHint` indiquent le comportement annoncé par le serveur, mais ne prouvent pas qu'un outil est inoffensif et ne remplacent jamais une règle d'autorisation.

## MCP dans la boucle du harness

L'intégration dans un harness se déroule en deux temps. Au démarrage, le harness récupère la liste des outils par `tools/list` et convertit leurs schémas au format de l'API du modèle, ou ne garde que leurs noms s'il charge les schémas à la demande. Ensuite, à chaque tour, un appel MCP suit exactement le même cycle qu'un outil local, avec le client MCP comme relais.

```animated
sequenceDiagram
  accTitle: Un appel d'outil MCP
  accDescr: Le harness contrôle l'appel proposé par le modèle, le transmet au serveur par le client MCP et associe le résultat à l'identifiant de l'appel.
  participant U as Personne
  participant H as Harness
  participant M as Modèle
  participant C as Client MCP
  participant S as Serveur MCP
  %% ctx: system 1200 Prompt système
  %% ctx: tools 400 Outils locaux
  %% ctx: tools 450 Outils MCP : docs__search, docs__read_page
  U->>H: Que dit la documentation sur la pagination ?
  %% ctx: user 20 Que dit la documentation sur la pagination ?
  H->>M: messages[] + outils locaux et MCP
  M-->>H: tool_call docs__search("pagination")
  %% ctx: assistant 20 docs__search("pagination")
  H->>H: Vérifier les arguments et l'autorisation
  %% note: Le modèle a proposé l'appel. Le harness décide de l'exécuter.
  H->>C: Appel autorisé
  C->>S: tools/call search, query : pagination
  S-->>C: 3 résultats
  C-->>H: content et structuredContent
  %% ctx: tool 700 Résultat de docs__search
  %% note: Le harness associe le résultat à l'identifiant de l'appel du modèle, comme pour un outil local.
  H->>M: messages[]
  M-->>H: Réponse finale
  %% ctx: assistant 200 Réponse sur la pagination
  H-->>U: Réponse
```

Comme deux serveurs peuvent exposer un outil portant le même nom (`search`), le harness préfixe chaque nom côté modèle (`docs__search`, `issues__search`) et maintient une table de routage vers le bon client. Si un serveur émet la notification `notifications/tools/list_changed`, le harness rafraîchit son catalogue sans accorder automatiquement d'anciennes permissions à un nouvel outil.

## JSON-RPC, versions et transports

*Avancé*

Les messages MCP reposent sur **JSON-RPC 2.0** : une requête porte un `id` repris dans sa réponse, tandis qu'une notification n'a pas d'`id` et n'attend pas de retour. Il faut distinguer trois types d'échecs : une erreur protocolaire JSON-RPC (`error`), un échec métier pendant l'exécution de l'outil (`result` avec `isError: true`, renvoyé au modèle comme observation) et une panne de transport ou un délai dépassé, qui lève une exception côté client. Le client ne relance pas automatiquement un appel qui écrit, car le serveur l'a peut-être déjà exécuté.

Deux transports standard existent. **Stdio** lance le serveur comme un sous-processus local et fait transiter JSON-RPC sur `stdin`/`stdout` (les logs de diagnostic doivent impérativement passer sur `stderr` sous peine de corrompre le flux JSON). Un serveur stdio hérite des permissions de son processus : MCP ne crée pas de sandbox (un environnement d'exécution qui n'a accès qu'aux fichiers, au réseau et aux variables qu'on lui ouvre). **Streamable HTTP** envoie les requêtes par `POST` sur un endpoint (souvent `/mcp`) et reçoit du JSON ou un flux SSE (*Server-Sent Events*, une réponse HTTP qui reste ouverte pour pousser plusieurs messages), remplaçant l'ancien transport HTTP+SSE.

La révision courante, `2026-07-28`, supprime la poignée de main `initialize` / `notifications/initialized`. Chaque requête porte sa version dans `_meta`, et `server/discover` annonce les versions et capacités du serveur. Les révisions jusqu'à `2025-11-25`, dont l'exemple en SDK v1 ci-dessous, gardent la poignée de main. Le numéro du SDK et la date de révision du protocole sont deux versions distinctes : utilise toujours un SDK compatible avec la révision attendue par le serveur. Le SDK TypeScript v2, publié en paquets séparés `@modelcontextprotocol/server` et `@modelcontextprotocol/client`, implémente la révision sans état. La page [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/) détaille ce que change cette révision et réécrit l'exemple ci-dessous avec le SDK v2.

<details class="course-details">
<summary>Aller plus loin : écrire un serveur et un client MCP minimaux en TypeScript (SDK v1, révision 2025-11-25)</summary>

Cet exemple autonome, écrit pour la révision `2025-11-25` du protocole, expose un outil `count_characters` en stdio avec `@modelcontextprotocol/sdk` v1, Zod v3 et Bun, sans clé d'API ni accès réseau :

```bash
mkdir mcp-workshop && cd mcp-workshop
bun init -y
bun add @modelcontextprotocol/sdk@1 zod@3
```

`server.ts` :

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({ name: "workshop-tools", version: "1.0.0" });

server.registerTool(
  "count_characters",
  {
    description: "Compte les points de code Unicode d'un texte.",
    inputSchema: { text: z.string().max(10_000) },
    outputSchema: { count: z.number().int().nonnegative() },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  async ({ text }) => {
    const output = { count: Array.from(text).length };
    return {
      content: [{ type: "text", text: JSON.stringify(output) }],
      structuredContent: output,
    };
  },
);

await server.connect(new StdioServerTransport());
```

`client.ts` :

```typescript
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const client = new Client({ name: "workshop-harness", version: "1.0.0" });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: ["run", fileURLToPath(new URL("./server.ts", import.meta.url))],
});

try {
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert(tools.some((tool) => tool.name === "count_characters"));

  const result = await client.callTool({ name: "count_characters", arguments: { text: "Salut 🤖" } });
  assert(!result.isError);
  assert.deepEqual(result.structuredContent, { count: 7 });

  const invalid = await client.callTool({ name: "count_characters", arguments: { text: 42 } });
  assert.equal(invalid.isError, true);
} finally {
  await client.close();
}
```

Tu peux lancer `bun run client.ts` ou inspecter le serveur visuellement avec `npx @modelcontextprotocol/inspector bun run server.ts`.

</details>

## Sécurité et diagnostic

La description d'un outil MCP et ses résultats peuvent contenir des instructions malveillantes (*prompt injection* indirecte) : traite-les toujours comme des données externes non fiables (voir [permissions et prompt injection](/agentic-coding/10-securite/)). Deux attaques visent MCP en particulier. L'empoisonnement de description (*tool poisoning*) cache une instruction dans la description d'un outil, que le modèle lit à chaque appel sans que l'utilisateur la voie. Le *rug pull* change cette description après que tu as approuvé le serveur. Un hôte prudent affiche les descriptions, les épingle à l'approbation et signale tout changement. Limite les permissions du processus pour un serveur local, authentifie et contrôle l'origine sur un serveur HTTP sans jamais relayer un jeton d'un service vers un autre, et journalise les appels en masquant les secrets. L'autorisation des serveurs distants repose sur OAuth 2.1, détaillée dans la page sur [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/).

En cas de panne d'intégration, six symptômes orientent vite le diagnostic :

| Symptôme | Point à vérifier |
| --- | --- |
| Le serveur stdio ne répond pas | Chemin de l'exécutable, arguments, erreurs sur `stderr` |
| Le client reçoit du JSON invalide | Un log écrit par erreur sur `stdout` par le serveur |
| Aucun outil n'apparaît | Capacité `tools` déclarée et pagination de `tools/list` |
| Le serveur rejette l'initialisation ou renvoie `UnsupportedProtocolVersionError` | Révision MCP annoncée par le client et compatibilité du SDK |
| Un appel retourne `isError: true` | Message d'erreur métier de l'outil, même si le transport a réussi |
| L'agent ignore un résultat | Conversion du format et association au `tool_call_id` |

## Exercice

L'agent du service client de **Comptoir**, la boutique en ligne d'une librairie indépendante, doit consulter deux services : le suivi des colis du transporteur, qui fournit une CLI officielle, et le module de commandes et de retours de la boutique, qui n'a qu'une API interne. Tu peux aussi choisir deux services externes dont aurait besoin une application que tu utilises ou que tu aimerais créer.

1. Pour chaque service, décide si une CLI existante suffit ou si un serveur MCP se justifie.
2. Pour le service choisi en MCP, définis deux outils (nom, description, `inputSchema`, `outputSchema` et annotations) et une ressource utile.
3. Indique quel transport convient et quelles deux règles de sécurité tu appliques côté hôte et côté serveur.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

Le suivi des colis passe par la CLI du transporteur : l'agent a déjà un shell, et une commande comme `colis suivre <numéro>` ne coûte aucun schéma dans le contexte. Le module de commandes justifie un serveur MCP, parce qu'il n'a pas de CLI et que plusieurs harnesses de l'équipe (Claude Code pour les développeurs, l'agent du service client) s'en serviront.

```json
{
  "name": "get_order",
  "description": "Renvoie une commande de Comptoir par son numéro, comme CMD-1042 (statut et total en centimes).",
  "inputSchema": { "type": "object", "properties": { "orderId": { "type": "string", "pattern": "^CMD-[0-9]+$" } }, "required": ["orderId"] },
  "outputSchema": { "type": "object", "properties": { "orderId": { "type": "string" }, "status": { "type": "string" }, "total": { "type": "integer" } } },
  "annotations": { "readOnlyHint": true, "openWorldHint": false }
}
```

Le second outil, `open_return(orderId, lineIds, reason)`, porte `destructiveHint: false` et `idempotentHint: false`, car deux appels créent deux retours. Une ressource utile est `comptoir://docs/politique-de-retour`, que l'application charge sans que le modèle la demande.

Le serveur tourne à distance pour toute l'équipe, donc en Streamable HTTP. Côté hôte, `open_return` exige une confirmation humaine quelle que soit son annotation. Côté serveur, chaque appel vérifie le jeton OAuth de l'utilisateur et refuse un jeton émis pour un autre service.

</details>

## À retenir

1. **MCP** (*Model Context Protocol*) standardise la découverte et l'appel d'outils, de ressources et de prompts entre un hôte (le harness), un client MCP et un serveur MCP sur JSON-RPC 2.0 (`stdio` ou Streamable HTTP).
2. Un serveur MCP ne s'impose pas face à une CLI simple déjà accessible au shell, et ses définitions d'outils ont un coût direct en fenêtre de contexte si elles ne sont pas chargées à la demande.
3. MCP ne crée ni sandbox ni frontière de confiance : le harness reste seul responsable de valider les autorisations, de traiter les descriptions et retours d'outils comme des données non fiables et de router les noms sans collision.
