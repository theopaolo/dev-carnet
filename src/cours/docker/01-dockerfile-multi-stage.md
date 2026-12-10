---
title: 'Dockerfile multi-stage'
order: 1
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Dockerfile multi-stage

Un Dockerfile multi-stage déclare plusieurs étapes (*stages*) dans un seul fichier, afin que chaque environnement construise uniquement l’étape dont il a besoin.

## Exemple Python (FastAPI)

```dockerfile
# ---------- Base commune ----------
FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
WORKDIR /app


# ---------- Développement ----------
FROM base AS dev
RUN apt-get update && apt-get install -y \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements-dev.txt .
RUN pip install --no-cache-dir -r requirements-dev.txt
COPY . .
CMD ["uvicorn","app.main:app","--host","0.0.0.0","--port","8000","--reload"]


# ---------- Build des dépendances ----------
FROM base AS builder
RUN apt-get update && apt-get install -y \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip wheel \
    --no-cache-dir \
    --wheel-dir /wheels \
    -r requirements.txt


# ---------- Production ----------
FROM base AS production
COPY --from=builder /wheels /wheels
RUN pip install \
    --no-cache-dir \
    /wheels/* \
    && rm -rf /wheels

COPY . .
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```mermaid
flowchart TD
    accTitle: Étapes d'un Dockerfile multi-stage Python (FastAPI)
    accDescr: L'étape base alimente d'une part l'étape dev pour le développement local, et d'autre part l'étape builder qui compile les dépendances avant de transmettre le résultat à l'étape production déployée en staging et en production.
    Base["base<br/>Python + config commune"]

    Base --> Dev["dev<br/>outils dev + reload"]

    Base --> Builder["builder<br/>gcc + libpq-dev<br/>compile les dépendances"]

    Builder --> Production["production<br/>runtime minimal"]

    Dev --> Local["Développement local"]
    Production --> Staging["Staging"]
    Production --> Prod["Production"]
```

L’étape `builder` ne se déploie pas : c’est une étape intermédiaire qui compile les dépendances en paquets *wheels*.

En local, Compose demande un stage précis avec `target` :

```
services:
  api:
    build:
      context: .
      target: dev
```

Docker construit alors jusqu’au stage `dev`, qui lance Uvicorn avec `--reload`.

## Exemple Node : le Dockerfile en un seul stage

```dockerfile
FROM node:24
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install
COPY . .
RUN npm run build
CMD ["npm", "start"]
```

Ce Dockerfile fonctionne, mais l’image finale embarque des outils inutiles en production :

- TypeScript
- Vite
- ESLint
- Vitest
- les fichiers source
- les outils de build
- les `devDependencies`

Le multi-stage découpe ce fichier en étapes spécialisées.

## Stage `base`

```dockerfile
FROM node:24-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
```

`base` contient ce que les autres stages partagent : Node.js, le dossier de travail et les fichiers `package.json`.

## Stage `dev`

```dockerfile
FROM base AS dev
RUN npm install
COPY . .
CMD ["npm", "run", "dev"]
```

Cette image peut contenir :

- les dépendances de développement
- TypeScript
- Vite
- le rechargement à chaud (*hot reload*)
- le code source
- les outils de débogage

Compose sélectionne ce stage avec `target` :

```yaml
build:
  context: .
  target: dev
```

## Stage `build`

```
FROM base AS build
RUN npm ci
COPY . .
RUN npm run build
```

Ce stage compile les sources TypeScript dans `dist/`. Il ne fait rien d’autre.

## Stage `production`

```dockerfile
FROM node:24-alpine AS production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
CMD ["node", "dist/server.js"]
```

L’instruction déterminante de ce stage ne copie que le résultat compilé :

```dockerfile
COPY --from=build /app/dist ./dist
```

Docker ignore ainsi les fichiers sources et les outils de compilation présents dans le stage `build`.

```mermaid
flowchart TD
    accTitle: Étapes d'un Dockerfile multi-stage Node.js
    accDescr: L'étape base sert de socle aux étapes dev et build. L'étape production récupère uniquement le dossier dist produit par build grâce à COPY --from=build.
    Base["base"]

    Base --> Dev["dev"]
    Base --> Build["build"]

    Build -->|"COPY --from=build"| Production["production"]

    Dev --> DevInfo["sources<br/>devDependencies<br/>Vite<br/>tests"]

    Production --> ProdInfo["dist/<br/>prod dependencies<br/>runtime"]
```

L’image de production n’a donc pas besoin de contenir :

- les tests
- ESLint
- Vite
- TypeScript
- les outils de build
- les `devDependencies`

On obtient ainsi :

- des images plus légères
- une surface d’attaque réduite
- des transferts et des démarrages plus rapides
- une frontière nette entre le build et l’exécution
