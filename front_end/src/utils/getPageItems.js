// Which page buttons to draw. Always: first page, last page, current page and one page on
// each side. Gaps become "ellipsis" markers.
//   page 1 of 10 -> 1 2 ... 10
//   page 5 of 10 -> 1 ... 4 5 6 ... 10
//   page 9 of 10 -> 1 ... 8 9 10
// A gap of exactly ONE page is filled with that page: "1 ... 3" would hide only page 2,
// and showing "2" is shorter than showing "...".
export const getPageItems = (page, totalPages, siblings = 1) => {
  const keep = new Set([1, totalPages])
  for (let i = page - siblings; i <= page + siblings; i++) {
    if (i >= 1 && i <= totalPages) keep.add(i)
  }

  const items = []
  let previous = 0
  for (const n of [...keep].sort((a, b) => a - b)) {
    if (n - previous === 2) items.push(previous + 1)
    else if (n - previous > 2) items.push('ellipsis')
    items.push(n)
    previous = n
  }
  return items
}
