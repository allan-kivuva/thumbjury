export function suggestedTitle(filename = "") {
  const clean = filename.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!clean || /^(?:thumbnail|thumb|image|img|untitled|screenshot|screen shot|export|final|photo|picture|youtube thumbnail|yt thumbnail|dsc|pxl)(?:[\s\d().-]|$)/i.test(clean) || /^\d+$/.test(clean) || /^.{1,3}$/.test(clean)) return "Your next video";
  return (clean[0].toUpperCase() + clean.slice(1)).slice(0, 100);
}
