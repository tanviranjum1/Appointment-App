// Neutralize spreadsheet formulas in user-provided fields.
export function csvCell(value){
  let text=String(value??"");
  if(/^[\s\uFEFF]*[=+\-@]/.test(text)||/^[\t\r\n]/.test(text))text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}
export function reportCsv(rows){
  const header=["Teacher","Student","Course","Start (UTC)","End (UTC)","Status"];
  return "\uFEFF"+[header,...rows.map(r=>[r.teacherName,r.studentName,r.courseTitle,new Date(r.start).toISOString(),new Date(r.end).toISOString(),r.status==="Submitted"?"Pending":r.status])].map(r=>r.map(csvCell).join(",")).join("\r\n");
}
export function downloadCsv(rows,name){
  const url=URL.createObjectURL(new Blob([reportCsv(rows)],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
