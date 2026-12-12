const qrcode=require('/home/claude/vendor/node_modules/qrcode-generator');
const c=JSON.parse(require('fs').readFileSync('codes.json'));
const out={};
for(const k of Object.keys(c)){const q=qrcode(0,'M');q.addData(c[k]);q.make();const n=q.getModuleCount();const m=[];for(let r=0;r<n;r++){let row='';for(let x=0;x<n;x++)row+=q.isDark(r,x)?'1':'0';m.push(row);}out[k]=m;}
require('fs').writeFileSync('mods.json',JSON.stringify(out));
