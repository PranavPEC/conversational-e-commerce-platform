// No props — purely visual placeholder card
// Shown (4 of them) at the end of the grid while the NEXT page loads, so the grid keeps its place

function ProductCardSkeleton() {
  return (
    <div className='bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden animate-pulse' aria-hidden='true'>
      <div className='w-full h-48 bg-zinc-800' />
      <div className='p-4 flex flex-col gap-3'>
        <div className='h-3 w-3/4 bg-zinc-800 rounded' />
        <div className='h-3 w-full bg-zinc-800 rounded' />
        <div className='h-3 w-1/3 bg-zinc-800 rounded mt-3' />
      </div>
    </div>
  )
}

export default ProductCardSkeleton
