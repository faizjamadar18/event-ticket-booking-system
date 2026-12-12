import { useRef, useState } from 'react'

const images = [
  ['conference', 'Talk under a patterned ceiling'],
  ['race', 'Trail runner on a hillside'],
  ['live-show', 'Outdoor gathering'],
  ['festival', 'Festival in pink light'],
  ['concert', 'Concert in golden light'],
  ['performance', 'Blue confetti over a stage'],
  ['audience', 'Crowd cheering in the front row'],
  ['talk', 'Conference with round tables'],
].map(([file, alt]) => ({ src: `/images/hero/${file}.jpg`, alt }))

export function EventImage({ initialImage }: { initialImage?: string }) {
  const [selected, setSelected] = useState(() => images.find(image => image.src === initialImage))
  const gallery = useRef<HTMLDialogElement>(null)

  function openGallery() {
    const dialog = gallery.current!
    if (dialog.showModal) dialog.showModal()
    else dialog.open = true
  }

  function closeGallery() {
    const dialog = gallery.current!
    if (dialog.close) dialog.close()
    else dialog.open = false
  }

  return <div className="event-cover">
    <input type="hidden" name="image" value={selected?.src ?? ''} />
    <button type="button" aria-haspopup="dialog" onClick={openGallery}>
      {selected ? <img src={selected.src} alt={selected.alt} /> : <span aria-hidden="true">+</span>}
      <strong>{selected ? 'Change image' : 'Choose image'}</strong>
    </button>
    <dialog ref={gallery} aria-label="Choose event image" className="event-gallery">
      <div className="gallery-title">
        <h2>Choose event image</h2>
        <button type="button" onClick={closeGallery} aria-label="Close">×</button>
      </div>
      <div className="gallery-images">
        {images.map(image => <button key={image.src} type="button" aria-pressed={selected === image}
          onClick={() => { setSelected(image); closeGallery() }}>
          <img src={image.src} alt={image.alt} />
        </button>)}
      </div>
    </dialog>
  </div>
}
