import {cp,mkdir,rm} from 'node:fs/promises';
import {build} from 'esbuild';
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const path of ['index.html','app.js','assets','auth','views','styles','tokens','components'])await cp(path,'dist/'+path,{recursive:true});
await build({stdin:{contents:"export {createClient} from '@supabase/supabase-js';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',target:'es2020',minify:true,outfile:'dist/auth/sdk.js'});
console.log('Local Supabase SDK generated.');