import { useState } from 'react'
import { Mail, Phone, MapPin } from 'lucide-react'
import { addEnquiry } from '../services/store'

const ADDRESS = 'MediCare+ Clinic, Shivaji Nagar, Pune, Maharashtra 411005'
const Q = encodeURIComponent(ADDRESS)

export function Contact() {
  const [f, setF] = useState({ name: '', email: '', mobile: '', city: '', message: '' })
  const [sent, setSent] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <>
      <h1 className="ms-title">Contact us</h1>
      <p className="ms-lead">Questions about booking or listing your clinic? Send us a message or visit us.</p>
      <div className="ms-grid3 ms-tiles">
        <div className="ms-card ms-tile"><span className="ms-ico"><Mail size={20} /></span><div><small>Email</small><a href="mailto:hello@medicareplus.in">hello@medicareplus.in</a></div></div>
        <div className="ms-card ms-tile"><span className="ms-ico"><Phone size={20} /></span><div><small>Phone</small><a href="tel:+919876543210">+91 98765 43210</a></div></div>
        <div className="ms-card ms-tile"><span className="ms-ico"><MapPin size={20} /></span><div><small>Address</small><span>{ADDRESS}</span></div></div>
      </div>
      <div className="ms-two ms-top">
        {sent ? <div className="ms-card"><h3>Message sent</h3><p>Thank you. We will reply to {f.email} soon.</p></div> : (
          <form className="ms-card" onSubmit={(e) => { e.preventDefault(); addEnquiry(f); setSent(true) }}>
            <h3>Send an enquiry</h3>
            <div className="ms-fgrid">
              <label>Name<input required minLength={2} value={f.name} onChange={set('name')} /></label>
              <label>Email<input type="email" required value={f.email} onChange={set('email')} /></label>
              <label>Mobile number<input type="tel" required pattern="[0-9+ ()-]{10,15}" value={f.mobile} onChange={set('mobile')} /></label>
              <label>City<input required value={f.city} onChange={set('city')} /></label>
              <label className="ms-full">Message<textarea required minLength={10} rows="3" value={f.message} onChange={set('message')} /></label>
            </div>
            <button className="ms-btn">Send message</button>
          </form>)}
        <div className="ms-card ms-map">
          <iframe title="MediCare+ location" loading="lazy" src={`https://www.google.com/maps?q=${Q}&output=embed`} />
          <a className="ms-btn ms-ghost" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${Q}`}>Open in Google Maps</a>
        </div>
      </div>
    </>
  )
}
