// Match the dropdown-unfold entrance: real height, centered by the modal's
// native auto margins, with no scaling of the report text or header.
const entrance={duration:320,easing:'cubic-bezier(.22, .75, .25, 1)',fill:'backwards'};
export function revealMatchupReport(dialog,content,html,reduced=false){
  const from=dialog.offsetHeight;
  content.innerHTML=html;
  content.scrollTop=0;
  const to=dialog.offsetHeight;
  if(reduced||!dialog.open||typeof dialog.animate!=='function'||typeof content.animate!=='function')return;
  const animations=[];
  try{
    if(from&&to&&from!==to)animations.push(dialog.animate([{height:from+'px'},{height:to+'px'}],entrance));
    animations.push(content.animate([{opacity:.45},{opacity:1}],entrance));
  }catch{
    // Rendering must never depend on WAAPI support.
    animations.forEach(animation=>animation.cancel());
    return;
  }
  return ()=>animations.forEach(animation=>animation.cancel());
}
