/** Trigger a browser download of CSV text. */
export function saveCsv(filename: string, csv: string) {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
}

/** Build a CSV from header + rows and trigger a browser download. */
export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
    const escape = (cell: string | number) => `"${String(cell).replace(/"/g, '""')}"`
    saveCsv(filename, [header, ...rows].map((row) => row.map(escape).join(",")).join("\r\n"))
}
