# Civil Engineering Separation & Integration Path

Civil Engineering (`civil_construction`) has been separated into an independent standalone project at `C:\Users\Bharath\Voice2blueprint_Civil_Studio` (default port `3002`).

## Why Separated
- Isolates the heavy Three.js / `@react-three/drei` / `@react-three/fiber` 3D architectural rendering pipeline, procedural furniture/textures, and Tamil Nadu BoQ/cost engines from the core Voice2Blueprint AI software/hardware platform.
- Prevents unstable 3D WebGL/SSR dependencies from impacting the remaining AI branches (`software_mobile`, `iot_hardware`, `industrial_mechanical`, `business_service`).

## Preserved Legacy Support
- Existing Civil Engineering records in `prisma/dev.db` remain intact and readable in `Voice2blueprint_AI`.
- Opening a legacy Civil project in `/projects/[id]` displays its preserved blueprint data (overview, requirements, room/opening SQL schedule, BoQ, and JSON export) and provides a handoff link to the standalone Civil Studio (`NEXT_PUBLIC_CIVIL_STUDIO_URL`, default `http://localhost:3002`).

## Future Re-Integration Contract
- **JSON Contract**: `CivilBuildingModelSpec` in `lib/types/blueprint.ts`.
- **API Bridge**: Core platform can forward `POST /api/projects` civil payloads or deep-link `/projects/[id]` to `NEXT_PUBLIC_CIVIL_STUDIO_URL`.
