# Financial Dashboard

Plataforma para reunir en un solo sitio todas tus inversiones (acciones, ETFs, fondos, bitcoin, oro) repartidas entre varios brókers, y seguirlas día a día: cuánto pesa cada parte, cuánto ganas o pierdes y cómo evoluciona tu patrimonio.

Es también un proyecto de aprendizaje: se construye en pasos pequeños, y cada decisión se explica.

## Estructura

```
financial-dashboard/
├── package.json          # raíz: agrupa los paquetes (npm workspaces)
└── backend/              # API en Node + TypeScript
    ├── drizzle.config.ts # configuración de Drizzle (dónde está el esquema, a qué base conectarse)
    ├── drizzle/          # migraciones SQL generadas: se suben a git y se pueden leer
    └── src/db/
        ├── schema.ts     # las tablas, descritas en TypeScript
        └── index.ts      # la conexión a la base de datos que usa el resto del backend
```

El frontend (React) llegará en un PR posterior.

## Tecnologías y por qué

| Pieza | Elección | Por qué |
| --- | --- | --- |
| Base de datos | PostgreSQL en [Neon](https://neon.com) (plan gratuito) | Plataforma online con varios usuarios; 1 GB gratis; no hay que instalar nada en local |
| Acceso a la base de datos | [Drizzle ORM](https://orm.drizzle.team) | Las consultas se parecen a SQL y TypeScript avisa de errores de columnas |
| Lenguaje | TypeScript en Node 22 | El mismo lenguaje en frontend y backend |

Regla del proyecto: **coste cero**. Solo servicios y APIs gratuitos.

## Puesta en marcha

Necesitas **Node.js 22 o superior**. No hace falta Docker ni PostgreSQL en tu ordenador.

1. Crea una cuenta gratuita en [Neon](https://neon.com) y un proyecto. Crea una rama `dev` para desarrollar (la rama `main` será la base de datos real).
2. En Neon, copia la *connection string* de la rama `dev`.
3. Instala las dependencias desde la raíz del repositorio:
   ```bash
   npm install
   ```
4. Crea tu archivo de configuración local y pega la connection string:
   ```bash
   cp backend/.env.example backend/.env
   ```
   `.env` está en `.gitignore`: nunca se sube a GitHub porque lleva tu contraseña.
5. Crea las tablas en Neon:
   ```bash
   npm run db:migrate -w backend
   ```
6. (Opcional) Mira las tablas: con `npm run db:studio -w backend`, en el editor web de Neon, o conectando pgAdmin con la misma connection string.

## Cómo cambiar la base de datos

1. Edita `backend/src/db/schema.ts`.
2. `npm run db:generate -w backend` compara el esquema con las migraciones anteriores y escribe un nuevo archivo `.sql` en `backend/drizzle/`.
3. Revisa ese `.sql`: es exactamente lo que se ejecutará.
4. `npm run db:migrate -w backend` lo aplica en la base de datos.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run typecheck -w backend` | Comprueba los tipos de TypeScript |
| `npm run db:generate -w backend` | Genera una migración SQL a partir de `schema.ts` |
| `npm run db:migrate -w backend` | Aplica las migraciones pendientes |
| `npm run db:studio -w backend` | Abre un visor de las tablas en el navegador |
