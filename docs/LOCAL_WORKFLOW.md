# Reglas de Trabajo Local — D-Creativo Website

1. **Solo en local**: Todo el desarrollo, pruebas y cambios se realizan únicamente en entorno local.
2. **Prohibido subir a producción sin orden explícita**: No hacer `git push`, despliegues a producción (Vercel, etc.) ni publicar cambios hasta que el usuario dé la orden directa.
3. **Seguridad y secretos**: Nunca subir llaves, tokens, credenciales ni archivos `.env*` al repositorio ni a la web.
4. **Revisión estricta de dependencias**: Nunca instalar paquetes ni ejecutar `npm install` / `pnpm install` a ciegas. Antes de instalar o actualizar cualquier dependencia, revisar `package.json`, el lockfile y qué paquetes se están agregando o modificando para evitar ataques de cadena de suministro o archivos maliciosos ocultos.
5. **Respetar la base de diseño**: El sitio de la agencia **d-creativo** ya cuenta con una base de diseño innovadora con animaciones y figuras; mantener esa identidad visual y calidad en cada cambio.
6. **Flujo profesional de Git (ramas y commits)**:
   - Nunca trabajar ni hacer commits directo en `main` sin orden explícita; crear ramas por tarea (`feat/...`, `fix/...`, `style/...`, `docs/...`).
   - **Nunca hacer `git commit` hasta que el usuario dé la orden explícita.**
   - Cuando el usuario autorice commitear, hacer **commits atómicos** (un cambio lógico por commit, nunca todo junto).
   - Documentar cada commit usando **Conventional Commits** (`tipo(alcance): descripción corta`), por ejemplo: `style(footer): add horizontal padding to newsletter inputs`.
   - Mantener todo en local hasta recibir la orden explícita de hacer `push` o subir a producción.
