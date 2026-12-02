import React, { useState } from 'react';
import {
  CalendarDays,
  Camera,
  Check,
  Clock3,
  Copy,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  UsersRound,
} from 'lucide-react';
import { useData } from '../context/DataContext';

export default function Footer({ onNavigatePage }) {
  const { brandInfo } = useData();
  const [pixCopied, setPixCopied] = useState(false);
  const currentYear = new Date().getFullYear();
  const phoneDigits = String(brandInfo.phone || '').replace(/\D/g, '');
  const whatsappPhone = phoneDigits
    ? (phoneDigits.startsWith('55') ? phoneDigits : `55${phoneDigits}`)
    : '';
  const mapUrl = brandInfo.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(brandInfo.address)}`
    : '';

  const handleCopyPix = async () => {
    if (!brandInfo.pixKey || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(brandInfo.pixKey);
      setPixCopied(true);
      window.setTimeout(() => setPixCopied(false), 2500);
    } catch {
      setPixCopied(false);
    }
  };

  const legalLinks = [
    { label: 'Termos de Uso', page: 'terms', href: '?pagina=termos' },
    { label: 'Política de Privacidade', page: 'privacy', href: '?pagina=privacidade' },
  ];

  const navigateLegal = (event, page) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigatePage(page);
  };

  const renderEmail = email => {
    const atIndex = email.indexOf('@');
    if (atIndex < 0) return email;
    return (
      <>
        {email.slice(0, atIndex + 1)}
        <wbr />
        {email.slice(atIndex + 1)}
      </>
    );
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <section className="footer-brand" aria-label="Sobre a Associação">
            <div className="footer-brand-header">
              <img
                src="/imagens/logo.png"
                alt="Logo da Associação Qualidade de Vida"
                className="brand-badge"
                width="48"
                height="48"
              />
              <div className="footer-brand-copy">
                <span className="footer-brand-title">{brandInfo.name}</span>
                {brandInfo.subtitle && <span className="footer-brand-subtitle">{brandInfo.subtitle}</span>}
              </div>
            </div>
            <p className="footer-desc">
              {brandInfo.mission || 'Convivência, cultura e qualidade de vida para a melhor idade.'}
            </p>
            <div className="footer-quick-links" aria-label="Acessos rápidos">
              <button type="button" aria-label="Ver ações" title="Ver ações" onClick={() => onNavigatePage('activities')}>
                <UsersRound size={18} />
              </button>
              <button type="button" aria-label="Ver calendário" title="Ver calendário" onClick={() => onNavigatePage('calendar')}>
                <CalendarDays size={18} />
              </button>
              <button type="button" aria-label="Abrir galeria de fotos" title="Abrir galeria de fotos" onClick={() => onNavigatePage('gallery')}>
                <Camera size={18} />
              </button>
            </div>
          </section>

          <section className="footer-col" aria-labelledby="footer-location-title">
            <h3 className="footer-col-title" id="footer-location-title">
              <MapPin size={18} aria-hidden="true" />
              Sede e Atendimento
            </h3>
            {brandInfo.address ? (
              <p className="footer-address">{brandInfo.address}</p>
            ) : (
              <p className="footer-address">Endereço da sede em breve.</p>
            )}
            {mapUrl && (
              <a className="footer-action-card" href={mapUrl} target="_blank" rel="noopener noreferrer">
                <Navigation size={18} aria-hidden="true" />
                <span>Como chegar</span>
              </a>
            )}
            <button className="footer-text-action" type="button" onClick={() => onNavigatePage('activities')}>
              <Clock3 size={16} aria-hidden="true" />
              Consultar horários das ações
            </button>
          </section>

          <section className="footer-col" aria-labelledby="footer-contact-title">
            <h3 className="footer-col-title" id="footer-contact-title">
              <Phone size={17} aria-hidden="true" />
              Fale Conosco
            </h3>
            {whatsappPhone && (
              <a
                className="footer-whatsapp-card"
                href={`https://wa.me/${whatsappPhone}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="footer-whatsapp-icon"><MessageCircle size={18} /></span>
                <span>
                  <strong>WhatsApp</strong>
                  <small>{brandInfo.phone}</small>
                </span>
              </a>
            )}
            {brandInfo.email && (
              <a className="footer-contact-link" href={`mailto:${brandInfo.email}`}>
                <Mail size={16} aria-hidden="true" />
                <span>{renderEmail(brandInfo.email)}</span>
              </a>
            )}
            {!brandInfo.phone && !brandInfo.email && (
              <p className="footer-address">Informações de contato em breve.</p>
            )}
          </section>

          <section className="footer-donation-card" aria-labelledby="footer-donation-title">
            <div className="footer-donation-heading">
              <span>Doações &amp; Apoio</span>
              <Heart size={17} fill="currentColor" aria-hidden="true" />
            </div>
            <h3 id="footer-donation-title">Doe e transforme vidas</h3>
            <p>Sua contribuição apoia atividades, encontros e ações da Associação.</p>
            <div className="footer-pix-box">
              <span className="footer-pix-label">Chave PIX (CNPJ)</span>
              <strong>{brandInfo.pixKey || 'Chave PIX ainda não cadastrada'}</strong>
              <small>Confira os dados do destinatário no seu banco antes de transferir.</small>
            </div>
            <button className="footer-pix-button" type="button" onClick={handleCopyPix} disabled={!brandInfo.pixKey}>
              {pixCopied ? <Check size={16} /> : <Copy size={16} />}
              {pixCopied ? 'Chave copiada' : 'Copiar chave PIX (CNPJ)'}
            </button>
          </section>
        </div>

        <div className="footer-bottom">
          <span>© {currentYear} {brandInfo.name}. Todos os direitos reservados.</span>
          <nav className="footer-legal-links" aria-label="Informações legais">
            {legalLinks.map(link => (
              <a key={link.page} href={link.href} onClick={event => navigateLegal(event, link.page)}>
                {link.label}
              </a>
            ))}
          </nav>
          <span className="footer-badge-flag">Feito com afeto no Brasil 🇧🇷</span>
        </div>
      </div>
    </footer>
  );
}
