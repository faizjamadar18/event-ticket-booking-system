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
    <button type="button" className="event-cover-trigger" aria-haspopup="dialog" onClick={openGallery}>
      <img src={selected?.src ?? '/images/hero/performance.jpg'} alt={selected?.alt ?? ''} />
      <span className="cover-picker-badge" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 3 3 4-5 5 6"/>
        </svg>
      </span>
      <span className="sr-only">{selected ? 'Change image' : 'Choose image'}</span>
    </button>
    <dialog ref={gallery} aria-labelledby="event-gallery-title" className="event-gallery">
      <header className="event-gallery-header">
        <div className="event-gallery-heading">
          <h2 id="event-gallery-title">Choose event image</h2>
          <p>Pick a cover that sets the tone for your event.</p>
        </div>
        <button type="button" className="event-gallery-close" onClick={closeGallery} aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className="gallery-images">
        {images.map(image => <button key={image.src} type="button" aria-pressed={selected === image}
          onClick={() => { setSelected(image); closeGallery() }}>
          <img src={image.src} alt={image.alt} loading="lazy" />
          <span className="gallery-image-check" aria-hidden="true">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12 4.5 4.5L19 7" />
            </svg>
          </span>
        </button>)}
      </div>
    </dialog>
  </div>
}
