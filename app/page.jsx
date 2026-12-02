"use client";

import { useEffect, useMemo, useState } from "react";
import { ALL_ZONES, INITIAL_BOOKINGS, PRICELIST_DATA } from "./data";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const CATEGORIES = ["Seminar", "Resepsi", "Pameran", "Wisuda", "Komersil"];
const WHATSAPP_NUMBER = "6282183422583";
const EMPTY_FORM = {
  applicantType: "Internal USK",
  category: "Seminar",
  packageId: "SEM-1",
  date: "",
  days: 1,
  hoursH1: 6,
  hoursH: 8,
  eventName: "",
  orgName: "",
  phone: "",
  participants: "",
};

function formatRupiah(value) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}

function formatDateID(value) {
  if (!value) return "-";
  const [year, month, day] = value.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function dateToKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getBookingsOnDate(bookings, date) {
  return bookings.filter((booking) => {
    if (booking.status === "Ditolak") return false;
    const start = new Date(`${booking.date}T00:00:00`);
    const count = booking.days || 1;
    return Array.from({ length: count }, (_, index) => {
      const covered = new Date(start);
      covered.setDate(start.getDate() + index);
      return dateToKey(covered);
    }).includes(date);
  });
}

function StatusDot({ tone = "mint" }) {
  return <span className={`status-dot status-dot-${tone}`} aria-hidden="true" />;
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("beranda");
  const [viewMonth, setViewMonth] = useState(new Date(2026, 10, 1));
  const [calendarDirection, setCalendarDirection] = useState(0);
  const [selectedDate, setSelectedDate] = useState("2026-11-18");
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [form, setForm] = useState(EMPTY_FORM);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [toast, setToast] = useState(null);
  const [modalBooking, setModalBooking] = useState(null);
  const [blockDate, setBlockDate] = useState("2026-11-28");
  const [blockTitle, setBlockTitle] = useState("");

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const targets = document.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return undefined;
    }

    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -32px 0px" });

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [activeTab]);

  const currentPackage = PRICELIST_DATA.find((item) => item.id === form.packageId) || PRICELIST_DATA[0];
  const isConcert = currentPackage.isConcert;
  const durationDays = isConcert ? 1 : Math.max(1, Number(form.days) || 1);
  const bookingTotal = isConcert
    ? Math.max(0, Number(form.hoursH1) || 0) * currentPackage.priceH1 + Math.max(1, Number(form.hoursH) || 1) * currentPackage.priceDay
    : currentPackage.price * durationDays;

  const conflicts = useMemo(() => {
    if (!form.date || !currentPackage) return [];
    return Array.from({ length: durationDays }, (_, index) => {
      const date = new Date(`${form.date}T00:00:00`);
      date.setDate(date.getDate() + index);
      const dateString = dateToKey(date);
      return getBookingsOnDate(bookings, dateString)
        .map((booking) => ({
          booking,
          date: dateString,
          zones: booking.zones.filter((zone) => currentPackage.zones.includes(zone)),
        }))
        .filter((entry) => entry.zones.length > 0);
    }).flat();
  }, [bookings, currentPackage, durationDays, form.date]);

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const offset = new Date(year, month, 1).getDay();
    const total = new Date(year, month + 1, 0).getDate();
    const weekCount = Math.ceil((offset + total) / 7);
    return Array.from({ length: weekCount * 7 }, (_, index) => {
      const dateValue = new Date(year, month, 1 - offset + index);
      const date = dateToKey(dateValue);
      const events = getBookingsOnDate(bookings, date);
      const zones = new Set(events.flatMap((event) => event.zones));
      const full = events.some((event) => event.isCampusBlock) || zones.size >= 4;
      const status = events.length === 0 ? "available" : full ? "full" : events.some((event) => event.status === "Booked") ? "booked" : "pending";
      const label = status === "available" ? "Tersedia" : full ? "Penuh atau agenda USK" : status === "booked" ? "Ada acara terkonfirmasi" : "Menunggu verifikasi";
      return {
        key: date,
        date,
        day: dateValue.getDate(),
        events,
        status,
        label,
        inCurrentMonth: dateValue.getMonth() === month,
      };
    });
  }, [bookings, viewMonth]);

  const selectedEvents = getBookingsOnDate(bookings, selectedDate);
  const selectedZones = new Set(selectedEvents.flatMap((event) => event.zones));
  const selectedIsFull = selectedEvents.some((event) => event.isCampusBlock) || selectedZones.size >= 4;
  const monthEvents = calendarDays.filter((day) => day.inCurrentMonth && day.events.length > 0).length;
  const monthAvailable = calendarDays.filter((day) => day.inCurrentMonth && day.status === "available").length;
  const filteredPrices = categoryFilter === "ALL"
    ? PRICELIST_DATA
    : PRICELIST_DATA.filter((item) => item.category === categoryFilter);

  function showMessage(message, type = "info") {
    setToast({ message, type });
  }

  function navigate(tab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function changeMonth(amount) {
    setCalendarDirection(Math.sign(amount));
    setViewMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  }

  function goToToday() {
    const today = new Date();
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const monthDifference = (today.getFullYear() - viewMonth.getFullYear()) * 12 + today.getMonth() - viewMonth.getMonth();
    setCalendarDirection(Math.sign(monthDifference));
    setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(date);
  }

  function selectCalendarDate(item) {
    if (!item.inCurrentMonth) {
      const year = Number(item.date.slice(0, 4));
      const month = Number(item.date.slice(5, 7)) - 1;
      const monthDifference = (year - viewMonth.getFullYear()) * 12 + month - viewMonth.getMonth();
      setCalendarDirection(Math.sign(monthDifference));
      setViewMonth(new Date(year, month, 1));
    }
    setSelectedDate(item.date);
  }

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function choosePackage(item) {
    setForm((current) => ({ ...current, category: item.category, packageId: item.id }));
    navigate("booking");
    showMessage("Paket berhasil dipilih ke formulir pemesanan.", "success");
  }

  function applyCalendarDate() {
    updateForm("date", selectedDate);
    navigate("booking");
    showMessage(`Tanggal ${formatDateID(selectedDate)} diterapkan ke formulir booking.`);
  }

  function submitBooking(event) {
    event.preventDefault();
    if (conflicts.length) {
      showMessage("Pilih tanggal atau zona lain karena jadwal bertabrakan.", "error");
      return;
    }

    const durationText = isConcert
      ? `H-1 (${form.hoursH1} Jam) & Hari-H (${form.hoursH} Jam)`
      : `${durationDays} Hari`;
    const whatsappMessage = [
      "Halo Admin AAC Dayan Dawood, saya ingin mengajukan pemesanan gedung.",
      "",
      `Nama kegiatan: ${form.eventName.trim()}`,
      `Nama pemohon/instansi: ${form.orgName.trim()}`,
      `Jenis pemohon: ${form.applicantType}`,
      `Kategori: ${currentPackage.categoryLabel}`,
      `Paket/ruangan: ${currentPackage.name}`,
      `Zona: ${currentPackage.zones.join(", ")}`,
      `Tanggal: ${formatDateID(form.date)}`,
      `Durasi: ${durationText}`,
      `Estimasi peserta: ${form.participants || "Belum diisi"}`,
      `WhatsApp penanggung jawab: ${form.phone.trim()}`,
      `Estimasi biaya: ${formatRupiah(bookingTotal)}`,
      "",
      "Mohon konfirmasi ketersediaan dan prosedur pembayaran. Saya akan melanjutkan pembayaran melalui WhatsApp setelah mendapat instruksi dari admin.",
      "Terima kasih.",
    ].join("\n");
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMessage)}`;
    const whatsappWindow = window.open(whatsappUrl, "_blank");
    if (whatsappWindow) {
      whatsappWindow.opener = null;
      whatsappWindow.focus();
    } else {
      window.location.assign(whatsappUrl);
    }

    const newBooking = {
      id: `BK-2026-${String(bookings.length + 1).padStart(3, "0")}`,
      eventName: form.eventName.trim(),
      orgName: form.orgName.trim(),
      applicantType: form.applicantType,
      category: currentPackage.category,
      packageName: currentPackage.name,
      zones: [...currentPackage.zones],
      date: form.date,
      days: durationDays,
      durationText,
      totalCost: bookingTotal,
      status: "Menunggu Verifikasi",
      paymentProof: null,
      isCampusBlock: false,
    };
    setBookings((current) => [newBooking, ...current]);
    setForm((current) => ({ ...current, eventName: "", orgName: "", phone: "", participants: "" }));
    if (whatsappWindow) {
      showMessage("Pesan WhatsApp sudah disiapkan. Tekan Kirim di WhatsApp; konfirmasi dan pembayaran dilanjutkan lewat chat.", "success");
    }
  }

  function changeBookingStatus(id, status) {
    setBookings((current) => current.map((booking) => booking.id !== id ? booking : {
      ...booking,
      status,
      paymentProof: status === "Booked" && !booking.paymentProof
        ? booking.applicantType === "Internal USK" ? "Disetujui Admin BUK" : "Tervalidasi Manual Admin"
        : booking.paymentProof,
    }));
    showMessage(`Status pengajuan diperbarui menjadi ${status}.`);
  }

  function addCampusBlock(event) {
    event.preventDefault();
    const entry = {
      id: `USK-${Date.now().toString().slice(-4)}`,
      eventName: blockTitle.trim(),
      orgName: "Universitas Syiah Kuala (Agenda Resmi)",
      applicantType: "Internal USK",
      category: "Wisuda",
      packageName: "Seluruh Zona Gedung AAC Dayan Dawood",
      zones: [...ALL_ZONES],
      date: blockDate,
      days: 1,
      durationText: "1 Hari",
      totalCost: 0,
      status: "Booked",
      paymentProof: "Agenda Resmi Universitas",
      isCampusBlock: true,
    };
    setBookings((current) => [entry, ...current]);
    setSelectedDate(blockDate);
    setBlockTitle("");
    showMessage(`Tanggal ${formatDateID(blockDate)} berhasil dikunci di kalender publik.`, "warning");
  }

  const userBookings = bookings.filter((booking) => !booking.isCampusBlock);
  const pendingCount = bookings.filter((booking) => ["Menunggu Verifikasi", "Menunggu Pembayaran"].includes(booking.status)).length;
  const bookedCount = bookings.filter((booking) => booking.status === "Booked").length;
  const revenue = bookings
    .filter((booking) => booking.status === "Booked" && booking.applicantType === "Eksternal / Umum")
    .reduce((sum, booking) => sum + booking.totalCost, 0);

  return (
    <>
      {toast && <div className={`toast toast-${toast.type}`} role="status">{toast.message}</div>}

      <div className="institution-bar">
        <div className="site-width institution-inner">
          <span><i /> UNIVERSITAS SYIAH KUALA <b>· BIRO UMUM DAN KEUANGAN</b></span>
          <span className="institution-caption">LAYANAN INFORMASI & PEMESANAN GEDUNG</span>
        </div>
      </div>

      <header className="site-header">
        <div className="site-width header-inner">
          <button className="brand" type="button" onClick={() => navigate("beranda")} aria-label="Kembali ke beranda">
            <span className="brand-emblem"><img src="/usk-icon.png" alt="" /></span>
            <span><strong>SIP-AAC Dayan Dawood</strong><small>Sistem Informasi Pemesanan Gedung USK</small></span>
          </button>
          <nav className="main-nav" aria-label="Navigasi utama">
            {[
              ["beranda", "Beranda"],
              ["pricelist", "Daftar Tarif"],
              ["booking", "Pemesanan Gedung"],
              ["pemohon", "Riwayat Pemesanan"],
              ["admin", "Admin Pengelola"],
            ].map(([id, label]) => (
              <button key={id} type="button" className={activeTab === id ? "nav-link active" : "nav-link"} onClick={() => navigate(id)}>
                {label}{id === "pemohon" && <span className="nav-count">{userBookings.length}</span>}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main>
        {activeTab === "beranda" && (
          <>
            <section className="hero">
              <img className="hero-image" src="/assets/aac-building.jpg" alt="" />
              <div className="hero-shade" />
              <div className="site-width hero-content">
                <div className="hero-copy">
                  <span className="eyebrow hero-eyebrow">DARUSSALAM · BANDA ACEH</span>
                  <p className="hero-overline">UNIVERSITAS SYIAH KUALA</p>
                  <h1>Pemesanan<br /><em>Gedung AAC</em></h1>
                  <p className="hero-description">Ruang untuk kegiatan akademik, pertemuan, dan perayaan. Periksa jadwal, pilih paket, lalu lanjutkan pengajuan bersama pengelola.</p>
                  <div className="hero-actions">
                    <button type="button" className="button button-gold" onClick={() => navigate("booking")}>Pemesanan Gedung <span>↗</span></button>
                    <button type="button" className="button button-glass" onClick={() => navigate("pricelist")}>Lihat tarif resmi</button>
                  </div>
                  <div className="hero-footnote"><span className="hero-footnote-line" /> Gedung AAC Dayan Dawood · USK</div>
                </div>
              </div>
            </section>

            <section className="site-width intro-strip scroll-reveal" data-reveal>
              <div className="intro-copy">
                <span className="eyebrow">ACADEMIC ACTIVITY CENTER</span>
                <h2>Fasilitas dan layanan gedung.</h2>
                <p>AAC Dayan Dawood menyediakan beberapa zona untuk kegiatan akademik, kemahasiswaan, pemerintahan, dan masyarakat.</p>
                <button className="text-link" type="button" onClick={() => navigate("pricelist")}>Lihat pilihan ruang dan tarif <span>→</span></button>
              </div>
              <div className="intro-stats">
                <div><strong>± 2.500</strong><span>kapasitas Event Hall</span></div>
                <div><strong>8 zona</strong><span>pilihan ruang dan area</span></div>
                <div><strong>USK</strong><span>di jantung kampus Darussalam</span></div>
              </div>
            </section>

            <section className="site-width booking-steps scroll-reveal" data-reveal aria-labelledby="booking-steps-title">
              <div className="steps-heading">
                <div><span className="eyebrow">ALUR PEMESANAN</span><h2 id="booking-steps-title">Dari cek jadwal sampai konfirmasi.</h2></div>
                <p>Semua pilihan ruang dan detail kegiatan disiapkan lebih dulu. Konfirmasi jadwal dan pembayaran dilanjutkan langsung melalui WhatsApp.</p>
              </div>
              <div className="steps-grid">
                <article className="step-card">
                  <div className="step-card-top"><span>01</span><i className="step-mark step-mark-calendar" aria-hidden="true" /></div>
                  <h3>Cek tanggal</h3>
                  <p>Lihat agenda kampus dan zona yang masih tersedia di kalender AAC.</p>
                  <a href="#availability-calendar">Lihat kalender <span>↗</span></a>
                </article>
                <article className="step-card">
                  <div className="step-card-top"><span>02</span><i className="step-mark step-mark-package" aria-hidden="true" /></div>
                  <h3>Pilih paket ruang</h3>
                  <p>Sesuaikan kategori kegiatan, ruangan, durasi, dan estimasi tarif.</p>
                  <button type="button" onClick={() => navigate("pricelist")}>Daftar tarif <span>↗</span></button>
                </article>
                <article className="step-card step-card-whatsapp">
                  <div className="step-card-top"><span>03</span><i className="step-mark step-mark-chat" aria-hidden="true" /></div>
                  <h3>Lanjut via WhatsApp</h3>
                  <p>Rincian pengajuan terisi otomatis. Admin mengonfirmasi jadwal dan memberi arahan pembayaran.</p>
                  <button type="button" onClick={() => navigate("booking")}>Mulai pemesanan <span>↗</span></button>
                </article>
              </div>
            </section>

            <section id="availability-calendar" className="site-width availability-section scroll-reveal" data-reveal aria-labelledby="calendar-title">
              <div className="section-heading">
                <div><span className="eyebrow">KALENDER GEDUNG AAC</span><h2 id="calendar-title">Periksa ketersediaan.</h2></div>
                <p>Pilih tanggal untuk melihat agenda dan status ketersediaan setiap zona.</p>
              </div>
              <div className="calendar-layout">
                <div className="calendar-card">
                  <div className="calendar-top">
                    <div className="calendar-month-copy">
                      <span className="eyebrow">KALENDER KETERSEDIAAN</span>
                      <h3 key={`${viewMonth.getFullYear()}-${viewMonth.getMonth()}`} aria-live="polite">{MONTHS[viewMonth.getMonth()]} <span>{viewMonth.getFullYear()}</span></h3>
                    </div>
                    <div className="calendar-actions">
                      <button type="button" className="today-button" onClick={goToToday}>Hari ini</button>
                      <button type="button" className="month-arrow" aria-label="Bulan sebelumnya" onClick={() => changeMonth(-1)}>‹</button>
                      <button type="button" className="month-arrow" aria-label="Bulan berikutnya" onClick={() => changeMonth(1)}>›</button>
                    </div>
                  </div>
                  <div className="calendar-summary" aria-label="Ringkasan ketersediaan bulan ini">
                    <div><span><strong>{monthAvailable}</strong><small>hari tersedia</small></span></div>
                    <div><span><strong>{monthEvents}</strong><small>hari dengan agenda</small></span></div>
                  </div>
                  <div className="round-calendar">
                    <div className="weekday-row">{WEEKDAYS.map((day) => <span key={day}>{day}</span>)}</div>
                    <div
                      key={`${viewMonth.getFullYear()}-${viewMonth.getMonth()}`}
                      className={`calendar-days${calendarDirection > 0 ? " month-forward" : calendarDirection < 0 ? " month-backward" : ""}`}
                    >
                      {calendarDays.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          className={`date-cell date-${item.status}${item.date === selectedDate ? " date-selected" : ""}${item.date === dateToKey(new Date()) ? " date-today" : ""}${item.inCurrentMonth ? "" : " date-outside"}`}
                          aria-label={`${item.day} ${MONTHS[Number(item.date.slice(5, 7)) - 1]} ${item.date.slice(0, 4)}, ${item.label}`}
                          aria-pressed={item.date === selectedDate}
                          onClick={() => selectCalendarDate(item)}
                        >
                          <span className="date-cell-head">
                            <span className="date-number">{item.day}</span>
                          </span>
                          <span className="calendar-markers" aria-hidden="true">
                            {item.events.length > 0
                              ? item.events.slice(0, 3).map((event) => (
                                <i
                                  key={`${item.key}-${event.id}`}
                                  className={event.isCampusBlock ? "marker-full" : event.status === "Booked" ? "marker-booked" : "marker-pending"}
                                />
                              ))
                              : <i className="marker-available" />}
                            {item.events.length > 3 && <b>+{item.events.length - 3}</b>}
                          </span>
                          <span className="calendar-status-label" aria-hidden="true">
                            {item.status === "available" ? "Tersedia" : item.status === "full" ? "Penuh" : "Agenda"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="calendar-legend">
                    <span><StatusDot tone="mint" /> Tersedia</span>
                    <span><StatusDot tone="gold" /> Ada agenda</span>
                    <span><StatusDot tone="coral" /> Penuh / agenda USK</span>
                  </div>
                </div>

                <aside key={selectedDate} className="date-detail">
                  <div className="detail-topline"><span className="detail-icon">◷</span><span className={`availability-pill ${selectedIsFull ? "pill-full" : selectedEvents.length ? "pill-partial" : "pill-open"}`}>{selectedIsFull ? "Penuh" : selectedEvents.length ? "Sebagian tersedia" : "Tersedia"}</span></div>
                  <span className="eyebrow">RINGKASAN TANGGAL</span>
                  <h3>{formatDateID(selectedDate)}</h3>
                  <p className="detail-subtitle">{selectedEvents.length ? "Agenda yang menggunakan zona pada tanggal ini." : "Belum ada agenda terdaftar. Seluruh zona siap dipertimbangkan."}</p>
                  {selectedEvents.length > 0 && (
                    <div className="event-list">
                      {selectedEvents.map((event) => (
                        <article key={event.id} className="event-item">
                          <StatusDot tone={event.status === "Booked" ? "coral" : "gold"} />
                          <div><strong>{event.eventName}</strong><small>{event.zones.join(" · ")}</small></div>
                        </article>
                      ))}
                    </div>
                  )}
                  <div className="zone-list">
                    {ALL_ZONES.map((zone) => (
                      <div key={zone} className={selectedZones.has(zone) ? "zone-row zone-locked" : "zone-row"}>
                        <span>{zone}</span><b>{selectedZones.has(zone) ? "Terpakai" : "Tersedia"}</b>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="button button-dark detail-book" onClick={applyCalendarDate}>Pilih tanggal ini <span>→</span></button>
                </aside>
              </div>
            </section>

            <section className="gallery-section scroll-reveal" data-reveal>
              <div className="site-width">
                <div className="section-heading gallery-heading">
                  <div><span className="eyebrow">GALERI GEDUNG AAC</span><h2>Dokumentasi kegiatan.</h2></div>
                  <p>Suasana kegiatan dan fasilitas Academic Activity Center Dayan Dawood.</p>
                </div>
                <div className="photo-gallery">
                  <figure className="gallery-photo gallery-main">
                    <img src="/assets/usk-graduation-2.jpg" alt="Prosesi wisuda di Event Hall AAC" loading="lazy" />
                    <figcaption><span>01 · EVENT HALL</span><strong>Prosesi wisuda</strong></figcaption>
                  </figure>
                  <figure className="gallery-photo gallery-secondary">
                    <img src="/assets/usk-graduation-3.jpg" alt="Wisudawan mengikuti prosesi di dalam AAC" loading="lazy" />
                    <figcaption><span>02 · KEGIATAN USK</span><strong>Acara di dalam gedung</strong></figcaption>
                  </figure>
                  <figure className="gallery-photo">
                    <img src="/assets/usk-graduation-4.jpg" alt="Suasana kegiatan di Gedung AAC" loading="lazy" />
                    <figcaption><span>03 · PROSESI</span><strong>Kegiatan akademik</strong></figcaption>
                  </figure>
                  <figure className="gallery-photo">
                    <img src="/assets/usk-graduation-5.jpg" alt="Suasana wisuda di AAC Dayan Dawood" loading="lazy" />
                    <figcaption><span>04 · FASILITAS</span><strong>Event Hall AAC</strong></figcaption>
                  </figure>
                  <figure className="gallery-photo gallery-building">
                    <img src="/assets/aac-building.jpg" alt="Tampak luar Gedung AAC Dayan Dawood" loading="lazy" />
                    <figcaption><span>05 · DARUSSALAM</span><strong>Berada di lingkungan kampus USK</strong></figcaption>
                  </figure>
                </div>
                <p className="gallery-credit">Dokumentasi kegiatan dan gedung: Universitas Syiah Kuala.</p>
              </div>
            </section>

            <section className="site-width closing-banner scroll-reveal" data-reveal>
              <div><span className="eyebrow">LAYANAN PEMESANAN</span><h2>Siapkan acara berikutnya<br />di Gedung AAC.</h2></div>
              <button type="button" className="button button-gold" onClick={() => navigate("booking")}>Pemesanan Gedung <span>↗</span></button>
            </section>
          </>
        )}

        {activeTab === "pricelist" && (
          <section className="site-width page-section">
            <div className="page-title"><span className="eyebrow">TARIF RESMI PENGELOLAAN GEDUNG AAC</span><h1>Daftar paket & tarif.</h1><p>Pilih kategori untuk melihat pilihan ruang, cakupan zona, dan tarif dasar.</p></div>
            <div className="filter-row">
              {["ALL", ...CATEGORIES].map((category) => <button key={category} type="button" className={categoryFilter === category ? "filter-chip selected" : "filter-chip"} onClick={() => setCategoryFilter(category)}>{category === "ALL" ? "Semua kategori" : category}</button>)}
            </div>
            <div className="price-grid">
              {filteredPrices.map((item) => (
                <article className="price-card" key={item.id}>
                  <div className="price-card-top"><span className="price-category">{item.categoryLabel}</span><span className="price-unit">{item.unit}</span></div>
                  <h2>{item.name}</h2>
                  <p className="price-zones">{item.zones.join(" · ")}</p>
                  <div className="price-amount">
                    {item.isConcert ? <><strong>{formatRupiah(item.priceH1)} <small>/ jam H-1</small></strong><strong>{formatRupiah(item.priceDay)} <small>/ jam Hari-H</small></strong></> : <strong>{formatRupiah(item.price)} <small>/ {item.unit.toLowerCase()}</small></strong>}
                  </div>
                  <button type="button" className="button button-dark" onClick={() => choosePackage(item)}>Pilih paket <span>→</span></button>
                </article>
              ))}
            </div>
            <div className="internal-note"><strong>Catatan Internal USK</strong><p>Kegiatan kemahasiswaan dan unit kerja USK tetap memilih paket sesuai untuk penguncian jadwal; penyesuaian tarif mengikuti disposisi Rektorat/BUK.</p></div>
          </section>
        )}

        {activeTab === "booking" && (
          <section className="site-width page-section">
            <div className="page-title page-title-workflow"><span className="eyebrow">FORMULIR RESERVASI</span><h1>Ajukan pemesanan.</h1><p>Lengkapi detail acara dan pemohon. Rincian akan disiapkan sebagai pesan WhatsApp untuk admin AAC.</p></div>
            <div className="booking-layout">
              <form className="booking-form panel" onSubmit={submitBooking}>
                <label className="field-label">Kategori pemohon *</label>
                <div className="applicant-options">
                  {["Internal USK", "Eksternal / Umum"].map((type) => <label key={type} className={form.applicantType === type ? "choice-card checked" : "choice-card"}><input type="radio" name="applicantType" value={type} checked={form.applicantType === type} onChange={(event) => updateForm("applicantType", event.target.value)} /><span><strong>{type}</strong><small>{type === "Internal USK" ? "Ormawa, fakultas, dan unit kerja" : "Alumni, instansi, EO, dan masyarakat"}</small></span></label>)}
                </div>
                <div className="form-grid">
                  <label className="field"><span>Kategori acara *</span><select value={form.category} onChange={(event) => { const category = event.target.value; const first = PRICELIST_DATA.find((item) => item.category === category); setForm((current) => ({ ...current, category, packageId: first.id })); }}>{CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
                  <label className="field"><span>Paket / ruangan *</span><select value={currentPackage.id} onChange={(event) => updateForm("packageId", event.target.value)}>{PRICELIST_DATA.filter((item) => item.category === form.category).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                  <label className="field"><span>Tanggal acara *</span><input type="date" required value={form.date} onChange={(event) => updateForm("date", event.target.value)} /></label>
                  {isConcert ? <><label className="field"><span>Persiapan H-1 (jam)</span><input type="number" min="0" max="24" value={form.hoursH1} onChange={(event) => updateForm("hoursH1", event.target.value)} /></label><label className="field"><span>Pelaksanaan Hari-H (jam) *</span><input type="number" min="1" max="24" value={form.hoursH} onChange={(event) => updateForm("hoursH", event.target.value)} /></label></> : <label className="field"><span>Durasi (hari) *</span><input type="number" min="1" max="14" value={form.days} onChange={(event) => updateForm("days", event.target.value)} /></label>}
                  <label className="field"><span>Nama kegiatan *</span><input required value={form.eventName} onChange={(event) => updateForm("eventName", event.target.value)} placeholder="Contoh: Seminar Nasional USK" /></label>
                  <label className="field"><span>Nama pemohon / instansi *</span><input required value={form.orgName} onChange={(event) => updateForm("orgName", event.target.value)} placeholder="Nama organisasi atau instansi" /></label>
                  <label className="field"><span>WhatsApp penanggung jawab *</span><input required type="tel" value={form.phone} onChange={(event) => updateForm("phone", event.target.value)} placeholder="08xx-xxxx-xxxx" /></label>
                  <label className="field"><span>Estimasi peserta</span><input type="number" min="1" value={form.participants} onChange={(event) => updateForm("participants", event.target.value)} placeholder="Jumlah peserta" /></label>
                </div>
                {form.date && <div className={conflicts.length ? "conflict-message conflict" : "conflict-message clear"}>{conflicts.length ? <><strong>Jadwal berbenturan</strong><span>{formatDateID(conflicts[0].date)} · {conflicts[0].zones.join(", ")} sudah digunakan oleh {conflicts[0].booking.eventName}.</span></> : <><strong>Tanggal dan zona tersedia</strong><span>Pengelola akan meninjau pengajuan sebelum mengunci jadwal.</span></>}</div>}
                <p className="whatsapp-notice"><span>WA</span> WhatsApp akan terbuka dengan pesan terisi. Periksa kembali lalu tekan Kirim di WhatsApp.</p>
                <button className="button button-dark submit-button" type="submit" disabled={conflicts.length > 0}>Lanjutkan ke WhatsApp <span>↗</span></button>
              </form>

              <aside className="cost-card">
                <span className="eyebrow">ESTIMASI BIAYA</span><h2>Ringkasan tarif</h2>
                <div className="cost-line"><span>Kategori acara</span><strong>{currentPackage.categoryLabel}</strong></div>
                <div className="cost-line"><span>Paket / ruangan</span><strong>{currentPackage.name}</strong></div>
                <div className="cost-line"><span>Tanggal</span><strong>{formatDateID(form.date)}</strong></div>
                <div className="cost-line"><span>Durasi</span><strong>{isConcert ? `${form.hoursH1} jam H-1 + ${form.hoursH} jam Hari-H` : `${durationDays} hari`}</strong></div>
                <div className="cost-zones"><span>Zona terpilih</span><div>{currentPackage.zones.map((zone) => <i key={zone}>{zone}</i>)}</div></div>
                <div className="cost-total"><span>Estimasi total</span><strong>{formatRupiah(bookingTotal)}</strong></div>
                <div className="payment-note"><strong>Konfirmasi & pembayaran</strong><span>Admin akan mengonfirmasi jadwal dan memberi arahan pembayaran melalui percakapan WhatsApp.</span></div>
                {form.applicantType === "Internal USK" && <p className="cost-note">Untuk kegiatan resmi Internal USK, penyesuaian tarif dapat mengikuti disposisi Rektorat/BUK.</p>}
              </aside>
            </div>
          </section>
        )}

        {activeTab === "pemohon" && (
          <section className="site-width page-section">
            <div className="page-title page-title-row page-title-workflow"><div><span className="eyebrow">PORTAL PELACAKAN PENGAJUAN</span><h1>Riwayat pemesanan.</h1><p>Pantau status pengajuan yang sedang ditinjau pengelola AAC.</p></div><button type="button" className="button button-dark" onClick={() => navigate("booking")}>+ Pemesanan baru</button></div>
            <div className="request-list">
              {userBookings.length === 0 ? <div className="empty-state">Belum ada pengajuan pemesanan.</div> : userBookings.map((booking) => <article className="request-card" key={booking.id}><div className="request-heading"><div><span className="request-id">#{booking.id}</span><span className="request-tag">{booking.category}</span><h2>{booking.eventName}</h2><p>{booking.orgName} · {booking.applicantType}</p></div><span className={`request-status status-${booking.status === "Booked" ? "booked" : booking.status === "Ditolak" ? "rejected" : "pending"}`}>{booking.status}</span></div><div className="request-details"><span><small>PAKET</small><strong>{booking.packageName}</strong></span><span><small>TANGGAL</small><strong>{formatDateID(booking.date)} · {booking.durationText}</strong></span><span><small>ESTIMASI TARIF</small><strong>{formatRupiah(booking.totalCost)}</strong></span></div><div className="request-footer"><span>{booking.paymentProof ? `Tindak lanjut: ${booking.paymentProof}` : "Pengajuan sedang ditinjau oleh pengelola AAC."}</span>{booking.status === "Booked" && <button type="button" className="text-link" onClick={() => setModalBooking(booking)}>Lihat ringkasan →</button>}</div></article>)}
            </div>
          </section>
        )}

        {activeTab === "admin" && (
          <section className="site-width page-section">
            <div className="page-title"><span className="eyebrow">PANEL PENGELOLA</span><h1>Kelola pengajuan.</h1><p>Ringkasan jadwal, verifikasi pemesanan, dan agenda kampus.</p></div>
            <div className="admin-stats"><div><small>Total pengajuan</small><strong>{bookings.length}</strong></div><div><small>Perlu verifikasi</small><strong>{pendingCount}</strong></div><div><small>Terkonfirmasi</small><strong>{bookedCount}</strong></div><div><small>Estimasi pendapatan</small><strong>{formatRupiah(revenue)}</strong></div></div>
            <div className="admin-layout"><div className="panel"><div className="panel-heading"><h2>Pengajuan masuk</h2><span>{bookings.length} agenda</span></div><div className="admin-list">{bookings.map((booking) => <article className="admin-item" key={booking.id}><div><span className="request-id">{booking.id} · {booking.applicantType}</span><h3>{booking.eventName}</h3><p>{booking.orgName} · {formatDateID(booking.date)} · {booking.packageName}</p><strong>{formatRupiah(booking.totalCost)}</strong></div><div className="admin-actions">{booking.status === "Menunggu Verifikasi" && <><button type="button" className="small-action approve" onClick={() => changeBookingStatus(booking.id, booking.applicantType === "Internal USK" ? "Booked" : "Menunggu Pembayaran")}>Setujui</button><button type="button" className="small-action reject" onClick={() => changeBookingStatus(booking.id, "Ditolak")}>Tolak</button></>}{booking.status === "Menunggu Pembayaran" && <button type="button" className="small-action approve" onClick={() => changeBookingStatus(booking.id, "Booked")}>Konfirmasi pembayaran</button>}{booking.status === "Booked" && <button type="button" className="small-action neutral" onClick={() => setModalBooking(booking)}>Ringkasan</button>}</div></article>)}</div></div>
              <aside className="panel block-panel"><span className="eyebrow">AGENDA RUTIN UNIVERSITAS</span><h2>Blokir tanggal kampus</h2><p>Kunci seluruh ruangan untuk wisuda, Dies Natalis, atau pemeliharaan.</p><form onSubmit={addCampusBlock}><label className="field"><span>Tanggal *</span><input type="date" required value={blockDate} onChange={(event) => setBlockDate(event.target.value)} /></label><label className="field"><span>Keterangan agenda *</span><input required value={blockTitle} onChange={(event) => setBlockTitle(event.target.value)} placeholder="Contoh: Wisuda USK" /></label><button className="button button-coral" type="submit">Kunci tanggal</button></form><div className="blocked-list"><h3>Tanggal terblokir</h3>{bookings.filter((booking) => booking.isCampusBlock).map((booking) => <div key={booking.id}><span>{formatDateID(booking.date)} · {booking.eventName}</span><button type="button" aria-label={`Hapus ${booking.eventName}`} onClick={() => setBookings((current) => current.filter((entry) => entry.id !== booking.id))}>×</button></div>)}</div></aside>
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="site-width footer-main">
          <div className="footer-identity">
            <img src="/usk-icon.png" alt="Lambang Universitas Syiah Kuala" />
            <div><span className="eyebrow">UNIVERSITAS SYIAH KUALA</span><h2>Academic Activity Center<br />Dayan Dawood</h2><p>Jl. Teuku Nyak Arief, Darussalam, Banda Aceh</p></div>
          </div>
          <div className="footer-links"><span className="footer-label">JELAJAHI</span><button type="button" onClick={() => navigate("beranda")}>Beranda</button><button type="button" onClick={() => navigate("pricelist")}>Daftar tarif</button><button type="button" onClick={() => navigate("booking")}>Pemesanan Gedung</button><button type="button" onClick={() => navigate("pemohon")}>Riwayat Pemesanan</button></div>
          <div className="footer-contact"><span className="footer-label">KONFIRMASI & PEMBAYARAN</span><p>Hubungi pengelola untuk konfirmasi jadwal dan arahan pembayaran.</p><a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer">Chat WhatsApp <span>↗</span></a></div>
        </div>
        <div className="site-width footer-bottom"><span>© Universitas Syiah Kuala · Layanan Pemesanan Gedung AAC</span><span>Darussalam, Banda Aceh</span></div>
      </footer>

      {modalBooking && <div className="modal-backdrop" role="presentation" onClick={() => setModalBooking(null)}><section className="reservation-modal" role="dialog" aria-modal="true" aria-labelledby="reservation-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" type="button" aria-label="Tutup" onClick={() => setModalBooking(null)}>×</button><span className="eyebrow">TERKONFIRMASI · {modalBooking.id}</span><h2 id="reservation-title">Ringkasan reservasi</h2><dl><div><dt>Kegiatan</dt><dd>{modalBooking.eventName}</dd></div><div><dt>Penyelenggara</dt><dd>{modalBooking.orgName}</dd></div><div><dt>Paket</dt><dd>{modalBooking.packageName}</dd></div><div><dt>Tanggal</dt><dd>{formatDateID(modalBooking.date)} · {modalBooking.durationText}</dd></div><div><dt>Estimasi tarif</dt><dd>{formatRupiah(modalBooking.totalCost)}</dd></div></dl><button type="button" className="button button-dark" onClick={() => window.print()}>Cetak / Simpan PDF</button></section></div>}
    </>
  );
}
