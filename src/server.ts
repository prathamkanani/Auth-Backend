// Why are we importing .js?
// 
// Because we're using TypeScript with NodeNext module resolution and compiling to native Node.js ESM.
// TypeScript understands that this import refers to the TypeScript source file during 
// compilation and preserves the .js specifier in the emitted JavaScript.
import { app } from "./app.js";
import { env } from "./config/env.js";

app.listen(env.PORT, () => {
  console.log(`Server is running on port ${env.PORT}`);
});