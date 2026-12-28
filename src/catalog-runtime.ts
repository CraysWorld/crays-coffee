import 'server-only';

// Only the private Amplify entry point can supply the catalogue binding.
// Keep login and account requests independent of the catalogue service.
export async function withCatalogRuntime<T>(read:()=>Promise<T>):Promise<T>{
  const runtime=process as NodeJS.Process & {craysCoffeeCatalog?:()=>Promise<void>};
  await runtime.craysCoffeeCatalog?.();
  return read();
}
