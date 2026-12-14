/** W drukach wieloczęściowych kolejność plików nie określa dokumentu głównego. */
export function mainPrintPdf(print: {number?: string; attachments?: string[]}) {
  const pdfs = (print.attachments ?? []).filter(file => /\.pdf$/i.test(file));
  const exact = pdfs.find(file => file.toLowerCase() === print.number?.toLowerCase()+".pdf");
  if (exact) return exact;
  const primary = pdfs.filter(file => /^(?:\d+(?:-[a-z])?[-_ ]+)?(?:projekt(?: ustawy)?|ustawa|sprawozdanie)(?:[. _-]|$)/i.test(file));
  if (primary.length === 1) return primary[0];
  if (pdfs.length === 1 && !/uzasadnienie|załącznik|strategia|plan limitu/i.test(pdfs[0])) return pdfs[0];
  return null;
}
