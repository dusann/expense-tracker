// Minimal types for the parts of xlsx-js-style we use (the package ships none).
declare module 'xlsx-js-style' {
  type WorkBook = { SheetNames: string[]; Sheets: Record<string, Record<string, unknown>> };
  const XLSX: {
    utils: {
      book_new(): WorkBook;
      book_append_sheet(wb: WorkBook, ws: Record<string, unknown>, name: string): void;
    };
    write(wb: WorkBook, options: { type: 'array'; bookType: 'xlsx' }): ArrayBuffer;
    read(
      data: Uint8Array,
      options: { type: 'array'; cellFormula?: boolean; cellStyles?: boolean },
    ): WorkBook;
  };
  export default XLSX;
}
