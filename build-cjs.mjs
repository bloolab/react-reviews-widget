// The CommonJS copy needs its own package.json, because this package is "type": "module".
import { writeFileSync } from "node:fs";
writeFileSync(new URL("./dist/cjs/package.json", import.meta.url), '{ "type": "commonjs" }\n');
