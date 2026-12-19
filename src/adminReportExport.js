import { adminReportFilename, buildAdminReportPdf } from './adminReportPdf.js';

function reportDocument(snapshot){
  if(!snapshot.rows.length)throw new Error('No matching report records to export.');
  const date=new Date();
  return {filename:adminReportFilename(snapshot,date),pdf:buildAdminReportPdf(snapshot,date)};
}
export async function downloadAdminReport(snapshot){
  const {filename,pdf}=reportDocument(snapshot);
  const url=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download=filename;
  document.body.appendChild(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  return filename;
}
export async function shareAdminReport(snapshot){
  const {filename,pdf}=reportDocument(snapshot);
  const file=new File([pdf],filename,{type:'application/pdf'});
  if(!navigator.share||!navigator.canShare?.({files:[file]}))throw new Error('File sharing is not supported in this browser. Use Download PDF instead.');
  await navigator.share({title:'Jaw AI report',files:[file]});
  return 'Share sheet closed.';
}
