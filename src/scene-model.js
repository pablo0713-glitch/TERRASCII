/* Annotation and transform validation, independent of the DOM. */
(function(root){
 const copy=value=>JSON.parse(JSON.stringify(value));
 function validText(value,max,label){if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(value))throw new Error('Invalid '+label);return value;}
 function font(value=''){validText(value,120,'font family');if(/[<>;{}\r\n]/.test(value))throw new Error('Invalid font family');return value;}
 function bounds(item,area){for(const k of ['map','x','y','width','height'])if(!Number.isSafeInteger(item[k])||item[k]<(k==='width'||k==='height'?1:0))throw new Error('Invalid '+k);if(item.map>=area.maps||item.x+item.width>area.width||item.y+item.height>area.height)throw new Error('Object must fit inside a map');}
 function label(input,area){
  if(!input||typeof input.id!=='string'||!input.id)throw new Error('Missing label identity');bounds(input,area);
  const text=validText(input.text,4000,'label text');if(!text.trim())throw new Error('Enter label text');
  const direction=input.direction??'auto';if(!['auto','ltr','rtl'].includes(direction))throw new Error('Invalid direction');
  const size=input.fontSize??18;if(!Number.isFinite(size)||size<6||size>128)throw new Error('Text size must be 6–128 px');
  if(!/^#[0-9a-f]{6}$/i.test(input.foreground||'')||input.background!==''&&!/^#[0-9a-f]{6}$/i.test(input.background||''))throw new Error('Use RGB label colors');
  const language=input.language??'';if(typeof language!=='string'||language.length>40||language&&!/^[A-Za-z0-9-]+$/.test(language))throw new Error('Invalid language tag');
  if(input.fit!==undefined&&typeof input.fit!=='boolean')throw new Error('Invalid text fitting option');
  const semantic=input.semantic??{};if(!semantic||typeof semantic!=='object'||Array.isArray(semantic))throw new Error('Invalid label metadata');
  return {id:input.id,map:input.map,x:input.x,y:input.y,width:input.width,height:input.height,text,direction,fontSize:size,foreground:input.foreground,background:input.background,fontFamily:font(input.fontFamily),language,fit:input.fit??true,semantic:copy(semantic)};
 }
 function labels(input=[],area){if(!Array.isArray(input)||input.length>1000)throw new Error('Use at most 1,000 labels per layer');const result=input.map(item=>label(item,area));if(new Set(result.map(item=>item.id)).size!==result.length)throw new Error('Duplicate label identity');return result;}
 function overlaps(a,b){return a.map===b.map&&a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;}
 function transform(tile,patch,area,others=[],replace=false){const result={...copy(tile),...copy(patch),id:tile.id};bounds(result,area);if(result.style?.fontFamily!==undefined)font(result.style.fontFamily);const collisions=others.filter(other=>other.id!==tile.id&&overlaps(result,other));if(collisions.length&&!replace)throw new Error('Destination overlaps another tile. Enable replacement to replace complete tiles.');return {tile:result,collisions:collisions.map(item=>item.id)};}
 const api=Object.freeze({font,bounds,label,labels,overlaps,transform});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TerrasciiScene=api;
})(globalThis);
