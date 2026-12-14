// Układ schematyczny, bez przypisywania posłom fizycznych foteli.
export const positions=Array.from({length:10},(_,i)=>28+i*4).flatMap((count,i)=>Array.from({length:count},(_,j)=>{
  const angle=Math.PI*j/(count-1),radius=114+i*16;
  return [272-radius*Math.cos(angle),267-radius*Math.sin(angle)];
}));
