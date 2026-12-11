import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Shield, LogOut, LayoutDashboard, Images, CalendarDays, Settings,
  Plus, Pencil, Trash2, X, CheckCircle, Users, CalendarCheck,
  HeartHandshake, Camera, Upload, Clock, MapPin, Star,
  ChevronRight, Search, AlertTriangle,
  Building2, ExternalLink, Globe, UserCheck, RefreshCw,
  Menu, LayoutGrid, Image, Calendar, Heart, Activity,
  KeyRound, Mail, ArrowLeft
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { adminApi, uploadApi, resolveImageUrl, toStoredUrl } from '../services/api';
import { siteData } from '../data/mockData';
import CadastroAdminPage from './CadastroAdminPage';
import { validateCPF, validateAdminPassword } from '../utils/adminValidation';
import DateField, { validateDateValue, MONTHS } from '../components/DateField';
import {
  pluralize,
  capitalize,
  getUpcomingEvents,
  relativeDayLabel,
  parseEventDate,
  toISODate,
  formatLongDate,
  greetingFor,
  getAttentionItems,
  daysUntil,
} from '../utils/adminDashboard';
import {
  getTitleSuggestions,
  getAlbumYear,
  getAlbumYearLabel,
  formatYearList,
  getSameEventAlbums,
} from '../utils/gallery.js';

const FieldError = ({ children }) => children ? <p style={{ color:'#DC2626', fontSize:'0.85rem', marginTop:5 }}>{children}</p> : null;
const focusFirstError = (errors) => {
  const field = Object.keys(errors)[0];
  if (field) Array.from(document.querySelectorAll(`[data-field="${field}"]`))
    .find(element => element.getClientRects().length)?.focus();
};

// Converte 'YYYY-MM-DD' em partes {day, month (0-11), year} para o DateField
const parseDateParts = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  if (!match) return { day: '', month: '', year: '' };
  return { day: Number(match[3]), month: Number(match[2]) - 1, year: Number(match[1]) };
};

// ── Modal de Confirmação de Exclusão ─────────────────────────────────────────
function ConfirmDeleteModal({ isOpen, onConfirm, onCancel, title, subtitle }) {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" onClick={onCancel} role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 420, textAlign:'center' }} onClick={e => e.stopPropagation()}>
        <div style={{ width:56, height:56, background:'#FEF2F2', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px' }}>
          <AlertTriangle size={28} color="#DC2626" />
        </div>
        <h3 style={{ fontFamily:'var(--font-serif)', fontSize:'1.35rem', marginBottom:8 }}>Confirmar Exclusão</h3>
        <p style={{ color:'var(--text-subtle)', marginBottom:6, fontSize:'0.95rem' }}><strong>{title}</strong></p>
        {subtitle && <p style={{ color:'var(--text-subtle)', marginBottom:24, fontSize:'0.87rem' }}>{subtitle}</p>}
        <div style={{ display:'flex', gap:12, justifyContent:'center' }}>
          <button className="btn btn-pill" onClick={onCancel}>Cancelar</button>
          <button className="btn" style={{ background:'#DC2626', color:'#fff' }} onClick={onConfirm}>Sim, Excluir</button>
        </div>
      </div>
    </div>
  );
}

// ── Formulário de Lembrança (Álbum) — upload direto e data padronizada ───────
function GalleryFormModal({ isOpen, item, onSave, onClose }) {
  const fileRef = useRef(null);
  const { backendConnected, showToast, galleryItems } = useData();
  const [form, setForm] = useState({
    title: item?.title || '',
    description: item?.description || '',
    date: item?.date || '',
    photos: item?.photos?.length > 0 ? [...item.photos] : (item?.image ? [item.image] : []),
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [dateParts, setDateParts] = useState({ day: '', month: '', year: '' });
  const [titleSuggestions, setTitleSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [sameEventWarning, setSameEventWarning] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      title: item?.title || '',
      description: item?.description || '',
      date: item?.date || '',
      photos: item?.photos?.length ? [...item.photos] : (item?.image ? [item.image] : []),
    });
    setDateParts(parseDateParts(item?.date));
    setUploading(false);
    setSaving(false);
    setErrors({});
    setTitleSuggestions([]);
    setShowSuggestions(false);
    setSameEventWarning(null);
  }, [item, isOpen]);

  const setField = (key, val) => setForm(p => ({ ...p, [key]: val }));

  // Sugestão de títulos ao digitar
  const handleTitleChange = (val) => {
    setField('title', val);
    setErrors(p => ({ ...p, title: '' }));
    if (val.trim().length >= 2) {
      const suggestions = getTitleSuggestions(galleryItems, val, item?.apiId);
      setTitleSuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
      // Avisa se já existe uma lembrança com mesmo evento
      const conflicts = getSameEventAlbums(galleryItems, val, item?.apiId);
      setSameEventWarning(conflicts.length > 0 ? { title: conflicts[0].title, years: formatYearList(conflicts) } : null);
    } else {
      setTitleSuggestions([]);
      setShowSuggestions(false);
      setSameEventWarning(null);
    }
  };

  const applySuggestion = (suggestion) => {
    const newTitle = suggestion.title;
    setField('title', newTitle);
    setShowSuggestions(false);
    setTitleSuggestions([]);
    const conflicts = getSameEventAlbums(galleryItems, newTitle, item?.apiId);
    setSameEventWarning(conflicts.length > 0 ? { title: conflicts[0].title, years: formatYearList(conflicts) } : null);
  };

  // Adiciona uma ou várias fotos por upload de arquivo(s)
  const handleFilesChange = async (e) => {
    const input = e.currentTarget;
    const files = Array.from(input.files || []);
    input.value = '';
    if (!files.length) return;
    const invalidFile = files.find(file => !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024);
    if (invalidFile) {
      showToast(invalidFile.size > 5 * 1024 * 1024
        ? 'Cada imagem deve ter no máximo 5 MB.'
        : 'Selecione apenas arquivos de imagem.', 'warning');
      return;
    }
    if (!backendConnected) {
      showToast('Backend offline. Não foi possível enviar as imagens.', 'warning');
      return;
    }

    setUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        uploadedUrls.push(resolveImageUrl(await uploadApi.upload(file)));
      }
      setForm(current => ({ ...current, photos: [...current.photos, ...uploadedUrls] }));
      setErrors(current => ({ ...current, photos: '' }));
    } catch (error) {
      showToast(error.message || 'Erro ao enviar imagem.', 'warning');
    } finally {
      setUploading(false);
    }
  };

  // Remove foto pelo índice
  const handleRemovePhoto = (idx) => {
    setField('photos', form.photos.filter((_, i) => i !== idx));
  };

  // Promove foto para capa (índice 0)
  const handleSetCover = (idx) => {
    if (idx === 0) return;
    const reordered = [form.photos[idx], ...form.photos.filter((_, i) => i !== idx)];
    setField('photos', reordered);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Título é obrigatório.';
    const dateErr = validateDateValue(form.date, true);
    if (dateErr) nextErrors.date = dateErr;
    if (!form.date) nextErrors.date = 'Informe a data do evento.';
    if (!form.photos.length) nextErrors.photos = 'Adicione pelo menos uma foto.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { focusFirstError(nextErrors); return; }
    setSaving(true);
    try {
      await onSave({
        title: form.title.trim(),
        description: form.description,
        date: form.date,
        image: form.photos[0] || '',
        photos: form.photos,
      });
      onClose();
    } finally { setSaving(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 680, maxHeight: '92vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Fechar">
          <X size={20} />
        </button>
        <div className="modal-header">
          <div style={{ display:'inline-flex', alignItems:'center', gap:6, color:'#0F2A66', marginBottom:6 }}>
            <Images size={18} /><span style={{ fontWeight:700, fontSize:'0.82rem', textTransform:'uppercase', letterSpacing:'0.08em' }}>Álbum de Lembranças</span>
          </div>
          <h3 className="modal-title">{item ? 'Editar Lembrança' : 'Nova Lembrança'}</h3>
          <p className="modal-subtitle">Adicione fotos do seu computador — a primeira é a capa da lembrança.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {/* ─── Título com sugestões ───────────────────────────────── */}
          <div className="form-group" style={{ position: 'relative' }}>
            <label className="form-label">
              Título <span style={{ color:'#DC2626' }}>*</span>
            </label>
            <input
              data-field="title"
              className="form-input"
              type="text"
              autoComplete="off"
              placeholder="Ex.: Festa de Natal 2026"
              value={form.title}
              onChange={e => handleTitleChange(e.target.value)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onFocus={() => titleSuggestions.length > 0 && setShowSuggestions(true)}
            />
            <FieldError>{errors.title}</FieldError>

            {/* Lista de sugestões */}
            {showSuggestions && (
              <ul
                role="listbox"
                aria-label="Sugestões de títulos existentes"
                style={{
                  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                  background: '#fff', border: '1.5px solid #0F2A66', borderRadius: 10,
                  boxShadow: '0 8px 24px rgba(15,42,102,0.13)', margin: 0, padding: '6px 0',
                  listStyle: 'none',
                }}
              >
                {titleSuggestions.map(s => (
                  <li key={s.key} role="option" aria-selected="false">
                    <button
                      type="button"
                      style={{
                        width: '100%', background: 'none', border: 'none', textAlign: 'left',
                        padding: '10px 16px', cursor: 'pointer', fontSize: '0.95rem',
                        display: 'flex', flexDirection: 'column', gap: 2,
                      }}
                      onMouseDown={() => applySuggestion(s)}
                    >
                      <span style={{ fontWeight: 700, color: '#0F2A66' }}>{s.title}</span>
                      <span style={{ fontSize: '0.78rem', color: '#475569' }}>
                        Já cadastrado em: {s.years.join(', ')}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Aviso de evento repetido */}
            {sameEventWarning && (
              <div
                role="alert"
                style={{
                  marginTop: 8, padding: '10px 14px', borderRadius: 8,
                  background: '#FFF7ED', border: '1.5px solid #F59E0B',
                  fontSize: '0.88rem', color: '#92400E', display: 'flex', gap: 8,
                }}
              >
                <span aria-hidden="true">⚠️</span>
                <span>
                  Já existe uma lembrança com título parecido (
                  <strong>"{sameEventWarning.title}"</strong>) cadastrada em{' '}
                  <strong>{sameEventWarning.years}</strong>. Use o mesmo título para que apareçam
                  juntas em "Outros anos deste evento".
                </span>
              </div>
            )}
          </div>

          {/* ─── Campo de Data Obrigatório ───────────────────────────── */}
          <DateField
            label="Data do Evento"
            required
            value={dateParts}
            onChange={({ day, month, year, isoString }) => {
              setDateParts({ day, month, year });
              setField('date', isoString);
              setErrors(p => ({ ...p, date: '' }));
            }}
            error={errors.date}
            dataField="date"
            idPrefix="gallery-date"
          />

          {/* Aviso visual quando data está vazia */}
          {!form.date && !errors.date && (
            <div
              role="note"
              style={{
                marginTop: -8, marginBottom: 16, padding: '10px 14px', borderRadius: 8,
                background: '#FEF9C3', border: '1.5px solid #EAB308',
                fontSize: '0.88rem', color: '#713F12', display: 'flex', gap: 8,
              }}
            >
              <span aria-hidden="true">📅</span>
              <span>
                <strong>Sem data:</strong> esta lembrança não aparecerá em nenhum ano no filtro da galeria.
              </span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Sobre / Descrição</label>
            <textarea className="form-input" rows={3} placeholder="Identifique a atividade e a ocasião. Ex.: Apresentação da Quadrilha da Melhor Idade na abertura do Limoeiro Junino, 2026."
              value={form.description} onChange={e => setField('description', e.target.value)}
              style={{ resize:'vertical', lineHeight:1.6 }} />
          </div>

          {/* ─── Seção de Fotos (Apenas Upload de Arquivos) ──────────────── */}
          <div style={{ background:'#F7F9FB', borderRadius:14, padding:'20px', border:'1px solid #E2E8F0', marginBottom:18 }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
              <label className="form-label" style={{ margin:0 }}>
                <Camera size={14} style={{ verticalAlign:'middle', marginRight:5 }} />
                Fotos da Lembrança
                <span style={{ marginLeft:8, fontWeight:400, color:'var(--text-subtle)', fontSize:'0.85rem' }}>
                  ({form.photos.length} {form.photos.length === 1 ? 'foto' : 'fotos'} • primeira = capa)
                </span>
              </label>
              <button
                type="button"
                className="btn btn-pill"
                style={{ padding:'6px 14px', fontSize:'0.85rem' }}
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                <Upload size={13} /> Adicionar fotos
              </button>
            </div>

            {/* Área de Upload Direto de Arquivos (múltiplos) */}
            <div
              onClick={() => fileRef.current?.click()}
              data-field="photos"
              style={{
                border:'2px dashed #0088FF', borderRadius:10, padding:'22px 20px', textAlign:'center',
                cursor:'pointer', background:'#EBF3FC', transition:'all 0.2s', marginBottom:14 }}
              onMouseEnter={e => { e.currentTarget.style.borderColor='#0F2A66'; e.currentTarget.style.background='#DCEAFB'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor='#0088FF'; e.currentTarget.style.background='#EBF3FC'; }}
            >
              <input ref={fileRef} type="file" accept="image/*" multiple style={{ display:'none' }} onChange={handleFilesChange} />
              <Upload size={26} color="#0F2A66" style={{ marginBottom:6 }} />
              <p style={{ fontSize:'0.9rem', color:'#0F2A66', fontWeight:700 }}>
                {uploading ? 'Carregando fotos...' : 'Clique ou arraste para selecionar fotos'}
              </p>
              <p style={{ fontSize:'0.76rem', color:'#475569', marginTop:4 }}>
                PNG, JPG, WEBP até 5MB cada • Selecione várias fotos de uma vez
              </p>
            </div>
            <FieldError>{errors.photos}</FieldError>

            {/* Grade de Miniaturas das Fotos Adicionadas */}
            {form.photos.length > 0 ? (
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(110px, 1fr))', gap:10 }}>
                {form.photos.map((photoSrc, idx) => (
                  <div key={idx} style={{ position:'relative', borderRadius:10, overflow:'hidden', aspectRatio:'1',
                    border: idx === 0 ? '3px solid #0F2A66' : '2px solid #E2E8F0',
                    boxShadow: idx === 0 ? '0 0 0 2px #EBF3FC' : 'none' }}>
                    <img src={photoSrc} alt={`Foto ${idx + 1}`}
                      style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }}
                      onError={e => { e.target.style.background='#E2E8F0'; e.target.style.display='none'; }} />

                    {/* Badge de Capa */}
                    {idx === 0 && (
                      <div style={{ position:'absolute', bottom:0, left:0, right:0,
                        background:'rgba(15, 42, 102, 0.85)', color:'#fff', fontSize:'0.62rem',
                        fontWeight:800, textAlign:'center', padding:'3px 4px', letterSpacing:'0.04em' }}>
                        ★ CAPA
                      </div>
                    )}

                    {/* Botões de ação */}
                    <div style={{ position:'absolute', top:4, right:4, display:'flex', flexDirection:'column', gap:3 }}>
                      {/* Remover */}
                      <button type="button"
                        style={{ width:22, height:22, background:'rgba(220,38,38,0.85)', border:'none', borderRadius:'50%',
                          display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#fff' }}
                        onClick={() => handleRemovePhoto(idx)} title="Remover foto">
                        <X size={12} />
                      </button>
                      {/* Definir como capa (apenas se não for o índice 0) */}
                      {idx > 0 && (
                        <button type="button"
                          style={{ width:22, height:22, background:'rgba(15, 42, 102, 0.85)', border:'none', borderRadius:'50%',
                            display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#fff', fontSize:'10px', fontWeight:700 }}
                          onClick={() => handleSetCover(idx)} title="Definir como capa">
                          ★
                        </button>
                      )}
                    </div>

                    {/* Número */}
                    <div style={{ position:'absolute', top:4, left:4, background:'rgba(0,0,0,0.5)', color:'#fff',
                      fontSize:'0.62rem', fontWeight:700, borderRadius:4, padding:'1px 5px' }}>
                      {idx + 1}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign:'center', padding:'18px', color:'var(--text-subtle)', fontSize:'0.85rem' }}>
                <Camera size={28} style={{ opacity:0.3, display:'block', margin:'0 auto 8px' }} />
                Nenhuma foto adicionada ainda. Clique na área acima para enviar fotos do seu computador.
              </div>
            )}
          </div>

          <div style={{ display:'flex', gap:12, justifyContent:'flex-end' }}>
            <button type="button" className="btn btn-pill" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={uploading || saving}>
              <CheckCircle size={15} /> {item ? 'Salvar Alterações' : 'Adicionar ao Álbum'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


function CalendarFormModal({ isOpen, item, onSave, onClose }) {
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '', desc: '', day: '', month: '', year: '', time: '', location: '', isHighlight: false
  });

  useEffect(() => {
    if (!isOpen) return;
    setForm(item ? {
      title: item.title || '', desc: item.desc || '', day: item.day ?? '', month: item.month ?? '',
      year: item.year ?? '', time: item.time || '', location: item.location || '', isHighlight: Boolean(item.isHighlight),
    } : { title:'', desc:'', day:'', month:'', year:'', time:'', location:'', isHighlight:false });
    setErrors({});
    setSaving(false);
  }, [item, isOpen]);

  const setField = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Título é obrigatório.';
    const dateErr = validateDateValue({ day: form.day, month: form.month, year: form.year }, true);
    if (dateErr) nextErrors.date = dateErr;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(form.time)) nextErrors.time = 'Informe um horário válido.';
    if (!form.location.trim()) nextErrors.location = 'Local é obrigatório.';
    if (!form.desc.trim()) nextErrors.desc = 'Descrição é obrigatória.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { focusFirstError(nextErrors); return; }
    setSaving(true);
    try { await onSave({
      title: form.title.trim(),
      desc: form.desc,
      day: parseInt(form.day, 10),
      month: parseInt(form.month, 10),
      year: parseInt(form.year, 10),
      time: form.time,
      location: form.location,
      isHighlight: form.isHighlight,
      status: item?.status || 'ativo'
    }); onClose(); } finally { setSaving(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 620, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Fechar">
          <X size={20} />
        </button>
        <div className="modal-header">
          <div style={{ display:'inline-flex', alignItems:'center', gap:6, color:'#0F2A66', marginBottom:6 }}>
            <CalendarDays size={18} /><span style={{ fontWeight:700, fontSize:'0.82rem', textTransform:'uppercase', letterSpacing:'0.08em' }}>Eventos</span>
          </div>
          <h3 className="modal-title">{item ? 'Editar Evento' : 'Novo Evento'}</h3>
          <p className="modal-subtitle">Cadastre um encontro ou evento para o calendário público.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label">Título da Ação <span style={{ color:'#DC2626' }}>*</span></label>
            <input className="form-input" type="text" placeholder="Ex: Tarde de Bingo Beneficente"
              data-field="title" value={form.title} onChange={e => { setField('title', e.target.value); setErrors(p => ({...p,title:''})); }} />
            <FieldError>{errors.title}</FieldError>
          </div>

          {/* Campo de Data Padronizado */}
          <DateField
            label="Data da Ação / Evento"
            required
            value={{ day: form.day, month: form.month, year: form.year }}
            onChange={({ day, month, year }) => {
              setForm(p => ({ ...p, day, month, year }));
              setErrors(p => ({ ...p, date: '' }));
            }}
            error={errors.date}
            dataField="date"
            idPrefix="calendar-event-date"
          />

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <div className="form-group">
              <label className="form-label"><Clock size={13} style={{ verticalAlign:'middle', marginRight:4 }} />Horário</label>
              <input data-field="time" className="form-input" type="time" value={form.time} onChange={e => {setField('time', e.target.value); setErrors(p => ({...p,time:''}));}} />
              <FieldError>{errors.time}</FieldError>
            </div>
            <div className="form-group">
              <label className="form-label"><MapPin size={13} style={{ verticalAlign:'middle', marginRight:4 }} />Local da Ação</label>
              <input className="form-input" type="text" placeholder="Ex: Salão Nobre, Sala de Música, Pátio Externo..."
                data-field="location" value={form.location} onChange={e => {setField('location', e.target.value); setErrors(p => ({...p,location:''}));}} />
              <FieldError>{errors.location}</FieldError>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Sobre a Ação</label>
            <textarea className="form-input" rows={3} placeholder="Descreva detalhes do encontro para os associados..."
              data-field="desc" value={form.desc} onChange={e => {setField('desc', e.target.value); setErrors(p => ({...p,desc:''}));}}
              style={{ resize:'vertical', lineHeight:1.6 }} />
            <FieldError>{errors.desc}</FieldError>
          </div>

          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20, padding:'12px 16px', background:'#F7F9FB', borderRadius:10, border:'1px solid #E2E8F0', cursor:'pointer' }}
            onClick={() => setField('isHighlight', !form.isHighlight)}>
            <div style={{ width:20, height:20, borderRadius:4, border:`2px solid ${form.isHighlight ? '#0F2A66' : '#475569'}`,
              background: form.isHighlight ? '#0F2A66' : 'transparent', display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.2s' }}>
              {form.isHighlight && <CheckCircle size={13} color="#fff" />}
            </div>
            <Star size={15} color={form.isHighlight ? '#E6007E' : '#475569'} fill={form.isHighlight ? '#E6007E' : 'none'} />
            <span style={{ fontSize:'0.9rem', fontWeight:600, color: form.isHighlight ? '#0B192C' : '#475569' }}>
              Marcar como Destaque do Mês
            </span>
            <span style={{ fontSize:'0.85rem', color:'#475569', marginLeft:'auto' }}>Aparece na sidebar do calendário</span>
          </div>

          <div style={{ display:'flex', gap:12, justifyContent:'flex-end' }}>
            <button type="button" className="btn btn-pill" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <CheckCircle size={15} /> {saving ? 'Salvando...' : (item ? 'Salvar Alterações' : 'Agendar no Calendário')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


// ── Formulário de Patrocinador (Modal) ──────────────────────────────────────
function SponsorFormModal({ isOpen, item, onSave, onClose }) {
  const { backendConnected, showToast } = useData();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: '',
    logo: '',
    websiteUrl: '',
    description: '',
    active: true
  });
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setForm({
        name: item.name || '',
        logo: item.logo || '',
        websiteUrl: item.websiteUrl || '',
        description: item.description || '',
        active: item.active !== undefined ? item.active : true
      });
    } else {
      setForm({
        name: '',
        logo: '',
        websiteUrl: '',
        description: '',
        active: true
      });
    }
    setErrors({});
    setUploading(false);
    setSaving(false);
  }, [item, isOpen]);

  if (!isOpen) return null;

  const setField = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Selecione um arquivo de imagem válido.', 'warning');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('A imagem deve ter no máximo 5 MB.', 'warning');
      e.target.value = '';
      return;
    }
    if (!backendConnected) {
      showToast('Backend offline. Não é possível enviar a logo agora.', 'warning');
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const url = await uploadApi.upload(file);
      setField('logo', resolveImageUrl(url));
    } catch (error) {
      showToast(error.message || 'Não foi possível enviar a logo.', 'warning');
    }
    finally { setUploading(false); }
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const websiteUrl = form.websiteUrl.trim() && !/^https?:\/\//i.test(form.websiteUrl.trim()) ? `https://${form.websiteUrl.trim()}` : form.websiteUrl.trim();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Nome é obrigatório.';
    if (websiteUrl && !/^https?:\/\/[^\s.]+(?:\.[^\s.]+)+/i.test(websiteUrl)) nextErrors.websiteUrl = 'Informe um endereço válido.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { focusFirstError(nextErrors); return; }
    setSaving(true);
    try { await onSave({
      ...form,
      websiteUrl,
      logo: form.logo.trim() || 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?q=80&w=400&auto=format&fit=crop'
    }); } finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 540, maxHeight: '92vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Fechar">
          <X size={20} />
        </button>
        <div className="modal-header">
          <div style={{ display:'inline-flex', alignItems:'center', gap:6, color:'#0F2A66', marginBottom:6 }}>
            <Building2 size={18} /><span style={{ fontWeight:700, fontSize:'0.82rem', textTransform:'uppercase', letterSpacing:'0.08em' }}>Patrocinadores & Parceiros</span>
          </div>
          <h3 className="modal-title">{item ? 'Editar Patrocinador' : 'Novo Patrocinador'}</h3>
          <p className="modal-subtitle">Empresa parceira — logo e nome aparecerão no carrossel da página inicial.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label">Nome da Empresa ou Comércio <span style={{ color:'#DC2626' }}>*</span></label>
            <input
              className="form-input"
              type="text"
              placeholder="Ex: Farmácia São Lucas, Padaria Central..."
              data-field="name"
              value={form.name}
              onChange={e => {setField('name', e.target.value); setErrors(p => ({...p,name:''}));}}
            />
            <FieldError>{errors.name}</FieldError>
          </div>

          <div className="form-group">
            <label className="form-label">
              <Globe size={13} style={{ verticalAlign:'middle', marginRight:4 }} />
              Website ou Rede Social
            </label>
            <input
              className="form-input"
              type="text"
              placeholder="Ex: https://instagram.com/empresa"
              data-field="websiteUrl" value={form.websiteUrl}
              onChange={e => {setField('websiteUrl', e.target.value); setErrors(p => ({...p,websiteUrl:''}));}}
            />
            <FieldError>{errors.websiteUrl}</FieldError>
          </div>

          <div className="form-group">
            <label className="form-label">
              <Camera size={14} style={{ verticalAlign:'middle', marginRight:5 }} />
              Logo da Empresa / Patrocinador
            </label>

            {/* Upload Direto de Imagem */}
            <div>
              <input
                type="file"
                ref={fileRef}
                accept="image/*"
                style={{ display:'none' }}
                onChange={handleFileUpload}
              />
              <div
                onClick={() => fileRef.current?.click()}
                data-field="logo"
                style={{
                  border:'2px dashed #0088FF', borderRadius:10, padding:'22px 20px', textAlign:'center',
                  cursor:'pointer', background:'#EBF3FC', transition:'all 0.2s', marginBottom:10 }}
                onMouseEnter={e => { e.currentTarget.style.borderColor='#0F2A66'; e.currentTarget.style.background='#DCEAFB'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor='#0088FF'; e.currentTarget.style.background='#EBF3FC'; }}
              >
                <Upload size={26} color="#0F2A66" style={{ marginBottom:6 }} />
                <p style={{ fontSize:'0.9rem', color:'#0F2A66', fontWeight:700 }}>
                  {uploading ? 'Enviando logo...' : 'Escolher arquivo de imagem do computador'}
                </p>
                <p style={{ fontSize:'0.76rem', color:'#475569', marginTop:4 }}>
                  PNG, JPG, WEBP até 5MB
                </p>
              </div>
            </div>

            {/* Preview do Logo */}
            {form.logo && (
              <div style={{ marginTop:12, padding:14, background:'#F7F9FB', border:'1px solid #E2E8F0', borderRadius:10, display:'flex', alignItems:'center', gap:14 }}>
                <div style={{ width:70, height:70, background:'#fff', borderRadius:8, border:'1px solid #E2E8F0', display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', padding:6 }}>
                  <img
                    src={resolveImageUrl(form.logo)}
                    alt="Pré-visualização do logo"
                    style={{ maxWidth:'100%', maxHeight:'100%', objectFit:'contain' }}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?q=80&w=400&auto=format&fit=crop';
                    }}
                  />
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:'0.82rem', fontWeight:700, color:'var(--text-main)' }}>Prévia do Logo</div>
                  <div style={{ fontSize:'0.85rem', color:'var(--text-subtle)' }}>Esta imagem será exibida no carrossel da página inicial.</div>
                  <button
                    type="button"
                    onClick={() => setField('logo', '')}
                    style={{ background:'none', border:'none', color:'#DC2626', fontSize:'0.85rem', cursor:'pointer', marginTop:4, padding:0, textDecoration:'underline' }}
                  >
                    Remover logo
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Breve Descrição ou Contrapartida (Opcional)</label>
            <textarea
              className="form-input"
              rows={2}
              placeholder="Ex: Apoia nossos cafés comunitários e festividades do forró..."
              value={form.description}
              onChange={e => setField('description', e.target.value)}
              style={{ resize:'vertical', lineHeight:1.5 }}
            />
          </div>

          <div
            style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20, padding:'10px 14px', background:'#F7F9FB', borderRadius:10, border:'1px solid #E2E8F0', cursor:'pointer' }}
            onClick={() => setField('active', !form.active)}
          >
            <div style={{ width:20, height:20, borderRadius:4, border:`2px solid ${form.active ? '#0F2A66' : '#475569'}`,
              background: form.active ? '#0F2A66' : 'transparent', display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.2s' }}>
              {form.active && <CheckCircle size={13} color="#fff" />}
            </div>
            <span style={{ fontSize:'0.88rem', fontWeight:600, color: form.active ? '#0B192C' : '#475569' }}>
              Ativo (visível no carrossel da página inicial)
            </span>
          </div>

          <div style={{ display:'flex', gap:12, justifyContent:'flex-end' }}>
            <button type="button" className="btn btn-pill" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={uploading || saving}>
              <CheckCircle size={15} /> {saving ? 'Salvando...' : (item ? 'Salvar Alterações' : 'Cadastrar Patrocinador')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


// ── PAINEL: VISÃO GERAL ──────────────────────────────────────────────────────
function OverviewSkeleton({ rows = 2 }) {
  return (
    <div className="admin-block-skeleton" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <span key={index} className="admin-skeleton admin-skeleton--row" />
      ))}
    </div>
  );
}

function OverviewError({ message, onRetry }) {
  return (
    <div className="admin-block-error" role="alert">
      <p>{message}</p>
      <button type="button" className="admin-inline-retry" onClick={onRetry}>
        <RefreshCw size={15} /> Tentar novamente
      </button>
    </div>
  );
}

function StatCard({ icon, value, singular, plural, actionLabel, onClick, loading, error, onRetry, tone }) {
  if (loading) {
    return (
      <div className={`admin-stat-card admin-stat-card--${tone} admin-stat-card--skeleton`} aria-hidden="true">
        <span className="admin-skeleton admin-skeleton--icon" />
        <span className="admin-skeleton admin-skeleton--value" />
        <span className="admin-skeleton admin-skeleton--label" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`admin-stat-card admin-stat-card--${tone} admin-stat-card--error`}>
        <span className="admin-stat-label">Não foi possível carregar</span>
        <button type="button" className="admin-inline-retry" onClick={onRetry}>
          <RefreshCw size={15} /> Tentar novamente
        </button>
      </div>
    );
  }

  const label = capitalize(pluralize(value, singular, plural));

  return (
    <button
      type="button"
      className={`admin-stat-card admin-stat-card--${tone}`}
      onClick={onClick}
      aria-label={`${label}. ${actionLabel}`}
    >
      <span className="admin-stat-icon">{icon}</span>
      <span className="admin-stat-value">{value}</span>
      <span className="admin-stat-label">{label}</span>
      <span className="admin-stat-cta" aria-hidden="true">
        Abrir <ChevronRight size={15} />
      </span>
    </button>
  );
}

function TabOverview({ onQuickAction, onEditEvent }) {
  const {
    galleryItems,
    galleryLoading,
    galleryError,
    reloadGallery,
    calendarEvents,
    calendarEventsLoading,
    calendarEventsError,
    reloadCalendarEvents,
    sponsors,
    sponsorsLoading,
    sponsorsError,
    reloadSponsors,
  } = useData();

  const [adminName] = useState(() => {
    try {
      return (localStorage.getItem('ami_admin_login') || '').trim();
    } catch (_) {
      return '';
    }
  });

  const now = new Date();
  const greeting = greetingFor(now);
  const longDate = formatLongDate(now);

  const retry = (action) => () => {
    Promise.resolve()
      .then(action)
      .catch(() => {});
  };

  const stats = [
    {
      key: 'events',
      tone: 'blue',
      icon: <CalendarCheck size={22} color="#0088FF" />,
      value: calendarEvents.length,
      singular: 'evento agendado',
      plural: 'eventos agendados',
      actionLabel: 'Abrir a seção de eventos',
      onClick: () => onQuickAction('calendar'),
      loading: calendarEventsLoading,
      error: calendarEventsError,
      onRetry: retry(reloadCalendarEvents),
    },
    {
      key: 'gallery',
      tone: 'blue',
      icon: <Images size={22} color="#0066CC" />,
      value: galleryItems.length,
      singular: 'lembrança no álbum',
      plural: 'lembranças no álbum',
      actionLabel: 'Abrir o álbum de lembranças',
      onClick: () => onQuickAction('gallery'),
      loading: galleryLoading,
      error: galleryError,
      onRetry: retry(reloadGallery),
    },
    {
      key: 'sponsors',
      tone: 'pink',
      icon: <Building2 size={22} color="#C9006E" />,
      value: (sponsors || []).length,
      singular: 'patrocinador & parceiro',
      plural: 'patrocinadores & parceiros',
      actionLabel: 'Abrir a seção de patrocinadores',
      onClick: () => onQuickAction('sponsors'),
      loading: sponsorsLoading,
      error: sponsorsError,
      onRetry: retry(reloadSponsors),
    },
  ];

  const quickActions = [
    { key: 'event', label: 'Novo evento', onClick: () => onQuickAction('calendar') },
    { key: 'gallery', label: 'Nova lembrança', onClick: () => onQuickAction('gallery') },
    { key: 'testimonial', label: 'Novo depoimento', onClick: () => onQuickAction('testimonials') },
    { key: 'sponsor', label: 'Novo patrocinador', onClick: () => onQuickAction('sponsors') },
  ];

  const upcomingEvents = getUpcomingEvents(calendarEvents).slice(0, 5);
  const attentionItems = getAttentionItems(calendarEvents);

  return (
    <div className="admin-overview">
      <header className="admin-overview-head">
        <h2 className="admin-section-title admin-greeting-title" id="overview-title">
          {greeting}{adminName ? `, ${adminName}` : ''}!
        </h2>
        <p className="admin-greeting-date">{longDate}</p>
        <p className="admin-overview-subtitle">Resumo do dia na Associação Qualidade de Vida.</p>
      </header>

      {/* Números */}
      <section className="admin-overview-section" aria-labelledby="overview-numbers">
        <h3 className="admin-visually-hidden" id="overview-numbers">Números do painel</h3>
        <div className="admin-stats-grid">
          {stats.map(({ key, ...stat }) => (
            <StatCard key={key} {...stat} />
          ))}
        </div>
      </section>

      {/* Atalhos rápidos */}
      <section className="admin-overview-section" aria-labelledby="overview-quick">
        <h3 className="admin-panel-title" id="overview-quick">Atalhos rápidos</h3>
        <div className="admin-quick-actions">
          {quickActions.map((action) => (
            <button key={action.key} type="button" className="admin-quick-btn" onClick={action.onClick}>
              <span className="admin-quick-icon" aria-hidden="true"><Plus size={18} /></span>
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="admin-overview-columns">
        {/* Precisa de atenção */}
        <section className="admin-panel" aria-labelledby="overview-attention">
          <div className="admin-panel-head">
            <h3 className="admin-panel-title" id="overview-attention">Precisa de atenção</h3>
          </div>

          {calendarEventsLoading ? (
            <OverviewSkeleton rows={2} />
          ) : calendarEventsError ? (
            <OverviewError message={calendarEventsError} onRetry={retry(reloadCalendarEvents)} />
          ) : attentionItems.length === 0 ? (
            <div className="admin-empty admin-empty--ok">
              <CheckCircle size={28} color="#0F2A66" aria-hidden="true" />
              <p><strong>Tudo em dia!</strong><br />Nenhuma pendência com os próximos eventos.</p>
            </div>
          ) : (
            <ul className="admin-attention-list">
              {attentionItems.map((item) => (
                <li key={item.id} className={`admin-attention-item admin-attention-item--${item.tone}`}>
                  <span className="admin-attention-icon" aria-hidden="true">
                    <AlertTriangle size={18} />
                  </span>
                  <div className="admin-attention-text">
                    <strong>{capitalize(item.text)}</strong>
                    <span>{item.hint}</span>
                  </div>
                  <button
                    type="button"
                    className="admin-attention-action"
                    onClick={() => (item.event ? onEditEvent(item.event) : onQuickAction('calendar'))}
                    aria-label={`Revisar: ${item.text}`}
                  >
                    Revisar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Próximos eventos */}
        <section className="admin-panel" aria-labelledby="overview-upcoming">
          <div className="admin-panel-head">
            <h3 className="admin-panel-title" id="overview-upcoming">Próximos eventos</h3>
          </div>

          {calendarEventsLoading ? (
            <OverviewSkeleton rows={3} />
          ) : calendarEventsError ? (
            <OverviewError message={calendarEventsError} onRetry={retry(reloadCalendarEvents)} />
          ) : upcomingEvents.length === 0 ? (
            <div className="admin-empty">
              <CalendarDays size={30} color="#64748B" aria-hidden="true" />
              <p>Nenhum evento futuro cadastrado.</p>
              <button type="button" className="admin-empty-action" onClick={() => onQuickAction('calendar')}>
                <Plus size={16} /> Novo evento
              </button>
            </div>
          ) : (
            <>
              <ul className="admin-upcoming-list">
                {upcomingEvents.map((event) => {
                  const diff = daysUntil(event, now);
                  const badgeTone = diff === 0 ? 'today' : diff === 1 ? 'tomorrow' : 'later';
                  return (
                    <li key={event.id} className="admin-upcoming-item">
                      <time
                        className="admin-upcoming-date"
                        dateTime={toISODate(parseEventDate(event))}
                        aria-label={`${event.day} de ${MONTHS[event.month]}`}
                      >
                        <span className="admin-upcoming-day">{event.day}</span>
                        <span className="admin-upcoming-month">{MONTHS[event.month]?.slice(0, 3)}</span>
                      </time>
                      <div className="admin-upcoming-info">
                        <span className="admin-upcoming-title">{event.title}</span>
                        <span className="admin-upcoming-meta">
                          <Clock size={14} aria-hidden="true" /> {event.time}
                          <MapPin size={14} aria-hidden="true" /> {event.location}
                        </span>
                      </div>
                      <span className={`admin-upcoming-badge admin-upcoming-badge--${badgeTone}`}>
                        {relativeDayLabel(event, now)}
                      </span>
                      <button
                        type="button"
                        className="admin-upcoming-edit"
                        onClick={() => onEditEvent(event)}
                        aria-label={`Editar evento ${event.title}`}
                      >
                        <Pencil size={15} /> Editar
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="admin-panel-footer">
                <button type="button" className="admin-link-button" onClick={() => onQuickAction('calendar')}>
                  Ver todos os eventos <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

// ── PAINEL: ÁLBUM DE LEMBRANÇAS ──────────────────────────────────────────────
function TabGallery({ openIntent, onIntentHandled }) {
  const { galleryItems, galleryLoading, galleryError, reloadGallery, addGalleryItem, updateGalleryItem, deleteGalleryItem } = useData();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (openIntent?.tab !== 'gallery') return;
    setEditingItem(null);
    setShowForm(true);
    onIntentHandled?.();
  }, [openIntent?.seq, openIntent?.tab, onIntentHandled]);

  // Lembranças sem data válida
  const undatedCount = galleryItems.filter(item => !getAlbumYear(item)).length;

  const filtered = galleryItems.filter(item => {
    const matchSearch = !search || item.title.toLowerCase().includes(search.toLowerCase()) || item.description?.toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  const handleSave = async (data) => {
    if (editingItem) {
      await updateGalleryItem(editingItem.id, data);
    } else {
      await addGalleryItem(data);
    }
    setEditingItem(null);
    setShowForm(false);
  };

  return (
      <div>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
          <div>
            <h2 className="admin-section-title">Álbum de Lembranças</h2>
            <p style={{ color:'var(--text-subtle)', fontSize:'0.9rem' }}>{capitalize(pluralize(galleryItems.length, 'lembrança cadastrada', 'lembranças cadastradas'))}</p>
          </div>
          <button className="btn btn-primary" onClick={() => { setEditingItem(null); setShowForm(true); }}>
            <Plus size={16} /> Nova Lembrança
          </button>
        </div>

        {/* Aviso de lembranças sem data */}
        {!galleryLoading && undatedCount > 0 && (
          <div
            role="alert"
            style={{
              marginBottom: 20, padding: '12px 16px', borderRadius: 10,
              background: '#FFF7ED', border: '1.5px solid #F59E0B',
              display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
            }}
          >
            <AlertTriangle size={18} color="#D97706" aria-hidden="true" />
            <span style={{ flex: 1, fontSize: '0.92rem', color: '#92400E' }}>
              <strong>{undatedCount} {undatedCount === 1 ? 'lembrança' : 'lembranças'} sem data</strong> — não
              {undatedCount === 1 ? ' aparece' : ' aparecem'} no filtro por ano da galeria pública.
            </span>
          </div>
        )}

        {/* Busca */}
        <div style={{ display:'flex', gap:12, marginBottom:22, flexWrap:'wrap' }}>
          <div style={{ position:'relative', flex:'1 1 220px' }}>
            <Search size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'#475569' }} />
            <input className="form-input" style={{ paddingLeft:36 }} type="text"
              placeholder="Buscar por título ou descrição..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {galleryLoading ? (
          <OverviewSkeleton rows={3} />
        ) : galleryError ? (
          <OverviewError message={galleryError} onRetry={() => { reloadGallery().catch(() => {}); }} />
        ) : filtered.length === 0 ? (
        <div style={{ textAlign:'center', padding:'48px 20px', color:'var(--text-subtle)' }}>
          <Images size={40} style={{ opacity:0.3, marginBottom:12, display:'block', margin:'0 auto 12px' }} />
          <p style={{ fontWeight:600 }}>Nenhuma lembrança encontrada.</p>
          <p style={{ fontSize:'0.85rem', marginTop:4 }}>Clique em "Nova Lembrança" para adicionar.</p>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(280px, 1fr))', gap:18 }}>
          {filtered.map(item => (
            <div key={item.id} style={{ background:'#fff', border:'1px solid #E2E8F0', borderRadius:14, overflow:'hidden', boxShadow:'0 2px 8px rgba(11, 25, 44, 0.04)', transition:'box-shadow 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.boxShadow='0 8px 24px rgba(11, 25, 44, 0.10)'}
              onMouseLeave={e => e.currentTarget.style.boxShadow='0 2px 8px rgba(11, 25, 44, 0.04)'}>
              <div style={{ height:160, overflow:'hidden', background:'#E2E8F0', position:'relative' }}>
                <img src={item.image} alt={item.title}
                  style={{ width:'100%', height:'100%', objectFit:'cover', transition:'transform 0.4s' }}
                  onMouseEnter={e => e.currentTarget.style.transform='scale(1.05)'}
                  onMouseLeave={e => e.currentTarget.style.transform='scale(1)'}
                                    onError={e => { e.target.style.display='none'; }} />
                                </div>
                                <div style={{ padding:'14px 16px' }}>
                <h4 style={{ fontFamily:'var(--font-serif)', fontSize:'1rem', marginBottom:4, lineHeight:1.3 }}>{item.title}</h4>
                {item.subtitle && <p style={{ fontSize:'0.85rem', color:'var(--text-subtle)', marginBottom:8 }}>{item.subtitle}</p>}
                {item.description && (
                  <p style={{ fontSize:'0.82rem', color:'var(--text-body)', lineHeight:1.55,
                    overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical' }}>
                    {item.description}
                  </p>
                )}
                <div style={{ display:'flex', gap:8, marginTop:12, justifyContent:'flex-end' }}>
                  <button className="btn btn-pill" style={{ padding:'5px 14px', fontSize:'0.8rem' }}
                    onClick={() => { setEditingItem(item); setShowForm(true); }}>
                    <Pencil size={12} /> Editar
                  </button>
                  <button className="btn" style={{ padding:'5px 14px', fontSize:'0.8rem', background:'#FEF2F2', color:'#B91C1C', border:'1px solid #FCA5A5' }}
                    onClick={() => setDeleteTarget(item)}>
                    <Trash2 size={12} /> Excluir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <GalleryFormModal isOpen={showForm} item={editingItem}
        onSave={handleSave} onClose={() => { setShowForm(false); setEditingItem(null); }} />

      <ConfirmDeleteModal isOpen={!!deleteTarget}
        title={deleteTarget?.title}
        subtitle="Esta lembrança será removida permanentemente do álbum público."
        onConfirm={() => { deleteGalleryItem(deleteTarget.id); setDeleteTarget(null); }}
        onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}

// ── PAINEL: EVENTOS DO CALENDÁRIO ───────────────────────────────────────
function TabCalendar({ openIntent, onIntentHandled }) {
  const { calendarEvents, calendarEventsLoading, calendarEventsError, reloadCalendarEvents, addCalendarEvent, updateCalendarEvent, deleteCalendarEvent } = useData();
  const [search, setSearch] = useState('');
  const [filterMonth, setFilterMonth] = useState('Todos');
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (openIntent?.tab !== 'calendar') return;
    if (openIntent.mode === 'edit' && openIntent.event) {
      setEditingEvent(openIntent.event);
    } else {
      setEditingEvent(null);
    }
    setShowForm(true);
    onIntentHandled?.();
  }, [openIntent?.seq, openIntent?.tab, openIntent?.mode, openIntent?.event, onIntentHandled]);

  const filtered = calendarEvents.filter(ev => {
    const matchMonth = filterMonth === 'Todos' || String(ev.month) === filterMonth;
    const matchSearch = !search || ev.title.toLowerCase().includes(search.toLowerCase()) || ev.desc?.toLowerCase().includes(search.toLowerCase());
    return matchMonth && matchSearch;
  }).sort((a, b) => {
    const da = a.year*10000+a.month*100+a.day;
    const db = b.year*10000+b.month*100+b.day;
    return da - db;
  });

  const handleSave = async (data) => {
    if (editingEvent) {
      await updateCalendarEvent(editingEvent.id, data);
    } else {
      await addCalendarEvent(data);
    }
    setEditingEvent(null);
    setShowForm(false);
  };

  return (
      <div>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24 }}>
          <div>
            <h2 className="admin-section-title">Eventos</h2>
                      <p style={{ color:'var(--text-subtle)', fontSize:'0.9rem' }}>{capitalize(pluralize(calendarEvents.length, 'evento cadastrado', 'eventos cadastrados'))}</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => { setEditingEvent(null); setShowForm(true); }}>
                      <Plus size={16} /> Novo Evento
          </button>
        </div>

        {/* Busca & Filtro de Mês */}
        <div style={{ display:'flex', gap:12, marginBottom:22, flexWrap:'wrap' }}>
          <div style={{ position:'relative', flex:'1 1 200px' }}>
            <Search size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'#475569' }} />
            <input className="form-input" style={{ paddingLeft:36 }} type="text"
              placeholder="Buscar ação..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-select" style={{ flex:'0 0 auto' }} value={filterMonth} onChange={e => setFilterMonth(e.target.value)}>
            <option value="Todos">Todos os Meses</option>
            {MONTHS.map((m, i) => <option key={i} value={String(i)}>{m}</option>)}
          </select>
        </div>

        {calendarEventsLoading ? (
          <OverviewSkeleton rows={3} />
        ) : calendarEventsError ? (
          <OverviewError message={calendarEventsError} onRetry={() => { reloadCalendarEvents().catch(() => {}); }} />
        ) : filtered.length === 0 ? (
        <div style={{ textAlign:'center', padding:'48px 20px', color:'var(--text-subtle)' }}>
          <CalendarDays size={40} style={{ opacity:0.3, marginBottom:12, display:'block', margin:'0 auto 12px' }} />
          <p style={{ fontWeight:600 }}>Nenhuma ação encontrada.</p>
          <p style={{ fontSize:'0.85rem', marginTop:4 }}>Clique em "Novo Evento" para agendar.</p>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {filtered.map(ev => (
            <div key={ev.id} style={{ background:'#fff', border:'1px solid #E2E8F0', borderRadius:14, padding:'16px 20px',
              display:'flex', gap:16, alignItems:'flex-start', boxShadow:'0 1px 4px rgba(11, 25, 44, 0.04)', transition:'box-shadow 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.boxShadow='0 4px 16px rgba(11, 25, 44, 0.08)'}
              onMouseLeave={e => e.currentTarget.style.boxShadow='0 1px 4px rgba(11, 25, 44, 0.04)'}>
              {/* Data */}
              <div style={{ minWidth:52, textAlign:'center', background:'var(--primary)', color:'#fff', borderRadius:10, padding:'8px 6px' }}>
                <div style={{ fontSize:'1.4rem', fontWeight:800, lineHeight:1 }}>{ev.day}</div>
                <div style={{ fontSize:'0.85rem', textTransform:'uppercase', letterSpacing:'0.06em', opacity:0.95 }}>
                  {MONTHS[ev.month]?.slice(0,3)}
                </div>
                <div style={{ fontSize:'0.85rem', opacity:0.9, marginTop:2 }}>{ev.year}</div>
              </div>
                            {/* Conteúdo */}
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', marginBottom:4 }}>
                                {ev.isHighlight && (
                                  <span style={{ display:'inline-flex', alignItems:'center', gap:3, fontSize:'0.85rem', fontWeight:700,
                                    color:'#92660A', background:'#FEF3C7', border:'1px solid #FDE68A', borderRadius:999, padding:'2px 9px' }}>
                                    <Star size={10} fill="#92660A" /> Destaque
                                  </span>
                                )}
                              </div>
                              <h4 style={{ fontWeight:700, fontSize:'0.97rem', marginBottom:4 }}>{ev.title}</h4>
                <div style={{ fontSize:'0.9rem', color:'var(--text-subtle)', display:'flex', gap:14, flexWrap:'wrap' }}>
                  <span style={{ display:'inline-flex', alignItems:'center', gap:3 }}><Clock size={11} /> {ev.time}</span>
                  {ev.location && <span style={{ display:'inline-flex', alignItems:'center', gap:3 }}><MapPin size={11} /> {ev.location}</span>}
                </div>
                {ev.desc && <p style={{ fontSize:'0.95rem', color:'var(--text-body)', marginTop:6, lineHeight:1.55 }}>{ev.desc}</p>}
              </div>
              {/* Ações */}
              <div style={{ display:'flex', flexDirection:'column', gap:6, alignSelf:'center' }}>
                <button className="btn btn-pill" style={{ padding:'6px 14px', fontSize:'0.8rem', whiteSpace:'nowrap' }}
                  onClick={() => { setEditingEvent(ev); setShowForm(true); }}>
                  <Pencil size={12} /> Editar
                </button>
                <button className="btn" style={{ padding:'6px 14px', fontSize:'0.8rem', background:'#FEF2F2', color:'#B91C1C', border:'1px solid #FCA5A5', whiteSpace:'nowrap' }}
                  onClick={() => setDeleteTarget(ev)}>
                  <Trash2 size={12} /> Excluir
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CalendarFormModal key={showForm ? (editingEvent?.id ?? 'new') : 'closed'} isOpen={showForm} item={editingEvent}
        onSave={handleSave} onClose={() => { setShowForm(false); setEditingEvent(null); }} />

      <ConfirmDeleteModal isOpen={!!deleteTarget}
        title={deleteTarget?.title}
        subtitle="Este evento será removido do calendário público."
        onConfirm={() => { deleteCalendarEvent(deleteTarget.id); setDeleteTarget(null); }}
        onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}

function ActivityFormModal({ isOpen, item, onSave, onClose }) {
  const { backendConnected } = useData();
  const imageInputRef = useRef(null);
  const [form, setForm] = useState(() => ({
    title: item?.title || '',
    image: item?.image || '',
    description: item?.description || '',
    details: item?.schedule?.details || '',
    days: item?.schedule?.days || '',
    startTime: item?.schedule?.time?.split(' às ')[0] || '',
    endTime: item?.schedule?.time?.split(' às ')[1] || '',
    location: item?.schedule?.location || '',
    responsible: item?.schedule?.instructor || '',
  }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  if (!isOpen) return null;
  const update = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: '' }));
  };
  const submit = async event => {
    event.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = 'Informe o título.';
    else if (form.title.trim().length > 200) next.title = 'Use até 200 caracteres.';
    if (!['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'].includes(form.days)) next.days = 'Selecione um dia da semana.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(form.startTime)) next.startTime = 'Informe um horário válido.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(form.endTime)) next.endTime = 'Informe um horário válido.';
    else if (form.startTime && form.endTime <= form.startTime) next.endTime = 'O término deve ser posterior ao início.';
    if (!form.location.trim()) next.location = 'Informe o local.';
    else if (form.location.trim().length > 200) next.location = 'Use até 200 caracteres.';
    if (!form.responsible.trim()) next.responsible = 'Informe o responsável.';
    else if (form.responsible.trim().length > 200) next.responsible = 'Use até 200 caracteres.';
    if (form.description.trim().length > 100) next.description = 'Use até 100 caracteres.';
    if (form.details.trim().length > 255) next.details = 'Use até 255 caracteres.';
    setErrors(next);
    if (Object.keys(next).length) { focusFirstError(next); return; }
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch {
      // O contexto apresenta o erro em uma notificação.
    } finally {
      setSaving(false);
    }
  };

  const uploadActionImage = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors(current => ({ ...current, image: 'Selecione um arquivo de imagem válido.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors(current => ({ ...current, image: 'A imagem deve ter no máximo 5 MB.' }));
      return;
    }
    if (!backendConnected) {
      setErrors(current => ({ ...current, image: 'Conecte o backend para enviar a imagem.' }));
      return;
    }
    setUploading(true);
    try {
      const url = await uploadApi.upload(file);
      setForm(current => ({ ...current, image: resolveImageUrl(url) }));
      setErrors(current => ({ ...current, image: '' }));
    } catch (error) {
      setErrors(current => ({ ...current, image: error.message || 'Não foi possível enviar a imagem.' }));
    } finally {
      setUploading(false);
    }
  };

  const fields = [
    ['title', 'Título', 'Ex.: Oficina de artesanato', 'text'],
    ['startTime', 'Horário de início', '', 'time'],
    ['endTime', 'Horário de término', '', 'time'],
    ['location', 'Local', 'Local dos encontros', 'text'],
    ['responsible', 'Instrutor / Responsável', 'Nome do responsável', 'text'],
  ];

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth:620, maxHeight:'90vh', overflowY:'auto' }} onClick={event => event.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Fechar"><X size={20} /></button>
        <div className="modal-header">
          <div style={{ display:'inline-flex', alignItems:'center', gap:6, color:'#0F2A66', marginBottom:6 }}>
            <Activity size={18} /><span style={{ fontWeight:700, fontSize:'0.82rem', textTransform:'uppercase', letterSpacing:'0.08em' }}>Ações da Associação</span>
          </div>
          <h3 className="modal-title">{item ? 'Editar Ação' : 'Nova Ação'}</h3>
          <p className="modal-subtitle">Preencha os dados disponíveis para esta ação.</p>
        </div>
        <form onSubmit={submit} noValidate>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))', gap:'0 16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="activity-days">Dia da semana <span style={{ color:'#DC2626' }}>*</span></label>
              <select id="activity-days" data-field="days" className="form-input" value={form.days} onChange={event => update('days', event.target.value)}>
                <option value="">Selecione um dia</option>
                <option value="domingo">Domingo</option>
                <option value="segunda">Segunda-feira</option>
                <option value="terca">Terça-feira</option>
                <option value="quarta">Quarta-feira</option>
                <option value="quinta">Quinta-feira</option>
                <option value="sexta">Sexta-feira</option>
                <option value="sabado">Sábado</option>
              </select>
              <FieldError>{errors.days}</FieldError>
            </div>
            {fields.map(([field, label, placeholder, type]) => (
              <div className="form-group" key={field}>
                <label className="form-label" htmlFor={`activity-${field}`}>{label}{['title', 'startTime', 'endTime', 'location', 'responsible'].includes(field) && <span style={{ color:'#DC2626' }}> *</span>}</label>
                <input id={`activity-${field}`} data-field={field} className="form-input" type={type} placeholder={placeholder}
                  value={form[field]} onChange={event => update(field, event.target.value)} maxLength={field === 'title' ? 250 : (['location', 'responsible'].includes(field) ? 255 : undefined)} />
                <FieldError>{errors[field]}</FieldError>
              </div>
            ))}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="activity-image">Imagem da ação</label>
            <input ref={imageInputRef} id="activity-image" type="file" accept="image/*" style={{ display:'none' }} onChange={uploadActionImage} disabled={uploading} />
            <div
              onClick={() => imageInputRef.current?.click()}
              data-field="image"
              style={{ border:'2px dashed #0088FF', borderRadius:10, padding:'20px', textAlign:'center', cursor:'pointer', background:'#F7F9FB', transition:'all 0.2s' }}
              onMouseEnter={event => { event.currentTarget.style.borderColor='#0F2A66'; event.currentTarget.style.background='#EBF3FC'; }}
              onMouseLeave={event => { event.currentTarget.style.borderColor='#0088FF'; event.currentTarget.style.background='#F7F9FB'; }}
            >
              <Upload size={22} color="#0F2A66" style={{ marginBottom:6 }} />
              <p style={{ fontSize:'0.88rem', color:'#0F2A66', fontWeight:700 }}>{uploading ? 'Enviando imagem...' : 'Escolher imagem do computador'}</p>
              <p style={{ fontSize:'0.76rem', color:'#475569', marginTop:3 }}>PNG, JPG ou WEBP até 5 MB</p>
            </div>
            {form.image && (
              <div style={{ marginTop:12, padding:14, background:'#F7F9FB', border:'1px solid #E2E8F0', borderRadius:10, display:'flex', alignItems:'center', gap:14 }}>
                <div style={{ width:110, height:76, background:'#fff', borderRadius:8, border:'1px solid #E2E8F0', display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', padding:4 }}>
                  <img src={form.image} alt="Prévia da imagem da ação" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:'0.82rem', fontWeight:700, color:'var(--text-main)' }}>Prévia da imagem</div>
                  <div style={{ fontSize:'0.85rem', color:'var(--text-subtle)' }}>Será exibida no card da ação.</div>
                  <button type="button" onClick={() => update('image', '')} style={{ background:'none', border:'none', color:'#DC2626', fontSize:'0.85rem', cursor:'pointer', marginTop:4, padding:0, textDecoration:'underline' }}>Remover imagem</button>
                </div>
              </div>
            )}
            <FieldError>{errors.image}</FieldError>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="activity-description">Descrição curta</label>
            <textarea id="activity-description" className="form-input" rows={3} maxLength={100} value={form.description} onChange={event => update('description', event.target.value)} />
            <FieldError>{errors.description}</FieldError>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="activity-details">Orientações e participação</label>
            <textarea id="activity-details" className="form-input" rows={4} maxLength={255} value={form.details} onChange={event => update('details', event.target.value)} />
            <FieldError>{errors.details}</FieldError>
          </div>
          <div style={{ display:'flex', justifyContent:'flex-end', gap:10, marginTop:12 }}>
            <button type="button" className="btn btn-pill" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
              <CheckCircle size={15} /> {uploading ? 'Enviando imagem...' : saving ? 'Salvando...' : (item ? 'Salvar Alterações' : 'Cadastrar Ação')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TabActions() {
  const { activities, activitiesLoading, activitiesError, reloadActivities, addActivity, updateActivity, deleteActivity } = useData();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const filtered = activities.filter(item => item.title.toLowerCase().includes(search.toLowerCase()));

  const save = async data => {
    if (editing) await updateActivity(editing.id, data);
    else await addActivity(data);
    setShowForm(false);
    setEditing(null);
  };

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24, flexWrap:'wrap', gap:14 }}>
        <div>
          <h2 className="admin-section-title">Ações</h2>
          <p style={{ color:'var(--text-subtle)', fontSize:'0.9rem' }}>{capitalize(pluralize(activities.length, 'ação cadastrada', 'ações cadastradas'))}</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={16} /> Adicionar ação</button>
      </div>
      <div style={{ display:'flex', gap:12, marginBottom:22 }}>
        <div style={{ position:'relative', flex:1 }}>
          <Search size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'#475569' }} />
          <input className="form-input" style={{ paddingLeft:36 }} placeholder="Buscar ação..." value={search} onChange={event => setSearch(event.target.value)} />
        </div>
      </div>
      {activitiesLoading ? (
        <p role="status" style={{ textAlign:'center', padding:40, color:'var(--text-subtle)' }}>Carregando ações...</p>
      ) : activitiesError ? (
        <div role="alert" style={{ textAlign:'center', padding:40, color:'var(--text-subtle)' }}>
          <p>Não foi possível carregar as ações.</p>
          <button className="btn btn-primary" onClick={async () => { try { await reloadActivities(); } catch {} }} style={{ marginTop:14 }}>Tentar novamente</button>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign:'center', padding:48, color:'var(--text-subtle)' }}>
          <Activity size={40} style={{ opacity:0.25, display:'block', margin:'0 auto 12px' }} />
          <p style={{ fontWeight:600 }}>Nenhuma ação cadastrada.</p>
          <p style={{ fontSize:'0.85rem', marginTop:4 }}>Adicione a primeira ação da Associação.</p>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(270px, 1fr))', gap:18 }}>
          {filtered.map(item => (
            <article key={item.id} style={{ background:'#fff', border:'1px solid #E2E8F0', borderRadius:14, padding:20, boxShadow:'0 2px 8px rgba(11, 25, 44, 0.04)' }}>
              <h3 style={{ fontSize:'1.05rem', marginBottom:10 }}>{item.title}</h3>
              <p style={{ color:'var(--text-subtle)', fontSize:'0.88rem', marginBottom:6 }}>{item.schedule.daysLabel || item.schedule.days}</p>
              <p style={{ color:'var(--text-subtle)', fontSize:'0.88rem', marginBottom:6 }}>{item.schedule.time}</p>
              <p style={{ color:'var(--text-subtle)', fontSize:'0.88rem' }}>{item.schedule.location}</p>
              <div style={{ display:'flex', gap:8, justifyContent:'flex-end', marginTop:18 }}>
                <button className="btn btn-pill" style={{ padding:'6px 13px', fontSize:'0.8rem' }} onClick={() => { setEditing(item); setShowForm(true); }}><Pencil size={12} /> Editar</button>
                <button className="btn" style={{ padding:'6px 13px', fontSize:'0.8rem', background:'#FEF2F2', color:'#B91C1C', border:'1px solid #FCA5A5' }} onClick={() => setDeleteTarget(item)}><Trash2 size={12} /> Excluir</button>
              </div>
            </article>
          ))}
        </div>
      )}
      <ActivityFormModal key={showForm ? (editing?.id ?? 'new') : 'closed'} isOpen={showForm} item={editing}
        onSave={save} onClose={() => { setShowForm(false); setEditing(null); }} />
      <ConfirmDeleteModal isOpen={!!deleteTarget} title={deleteTarget?.title} subtitle="Esta ação será removida da página pública."
        onConfirm={async () => {
          try { await deleteActivity(deleteTarget.id); setDeleteTarget(null); } catch {}
        }} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}

// ── PAINEL: PATROCINADORES & PARCEIROS ───────────────────────────────────────
function TabSponsors({ openIntent, onIntentHandled }) {
  const { sponsors, sponsorsLoading, sponsorsError, reloadSponsors, addSponsor, updateSponsor, deleteSponsor } = useData();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingSponsor, setEditingSponsor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (openIntent?.tab !== 'sponsors') return;
    setEditingSponsor(null);
    setShowForm(true);
    onIntentHandled?.();
  }, [openIntent?.seq, openIntent?.tab, onIntentHandled]);

  const sponsorList = sponsors || [];

  const filtered = sponsorList.filter(sp => {
    const matchSearch = !search || sp.name?.toLowerCase().includes(search.toLowerCase()) || sp.description?.toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  const handleSave = async (data) => {
    if (editingSponsor) {
      await updateSponsor(editingSponsor.id, data);
    } else {
      await addSponsor(data);
    }
    setShowForm(false);
    setEditingSponsor(null);
  };

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24 }}>
        <div>
          <h2 className="admin-section-title">Patrocinadores & Parceiros</h2>
          <p style={{ color:'var(--text-subtle)', fontSize:'0.9rem' }}>
            {capitalize(pluralize(sponsorList.length, 'patrocinador cadastrado', 'patrocinadores cadastrados'))}
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setEditingSponsor(null); setShowForm(true); }}
        >
          <Plus size={16} /> Novo Patrocinador
        </button>
      </div>

      {/* Filtros e Busca */}
      <div style={{ display:'flex', gap:12, marginBottom:22, flexWrap:'wrap' }}>
        <div style={{ position:'relative', flex:'1 1 220px' }}>
          <Search size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'#475569' }} />
          <input
            className="form-input"
            style={{ paddingLeft:36 }}
            type="text"
            placeholder="Buscar por nome da empresa ou descrição..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

            {/* Grid de Patrocinadores */}
            {sponsorsLoading ? (
              <OverviewSkeleton rows={3} />
            ) : sponsorsError ? (
              <OverviewError message={sponsorsError} onRetry={() => { reloadSponsors().catch(() => {}); }} />
            ) : filtered.length === 0 ? (
              <div style={{ textAlign:'center', padding:'48px 20px', color:'var(--text-subtle)' }}>
                <Building2 size={40} style={{ opacity:0.3, marginBottom:12, display:'block', margin:'0 auto 12px' }} />
                <p style={{ fontWeight:600 }}>Nenhum patrocinador encontrado.</p>
                <p style={{ fontSize:'0.85rem', marginTop:4 }}>Clique em "Novo Patrocinador" para adicionar.</p>
              </div>
            ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(280px, 1fr))', gap:18 }}>
          {filtered.map(sponsor => (
            <div
              key={sponsor.id}
              style={{
                background: '#fff',
                border: '1px solid #E2E8F0',
                borderRadius: 14,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 2px 8px rgba(11, 25, 44, 0.04)',
                transition: 'box-shadow 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.boxShadow='0 8px 24px rgba(11, 25, 44, 0.10)'}
              onMouseLeave={e => e.currentTarget.style.boxShadow='0 2px 8px rgba(11, 25, 44, 0.04)'}
            >
              <div>
                              {/* Header com Badge e Status */}
                              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
                                <span style={{
                                  fontSize: '0.85rem',
                                  fontWeight: 700,
                                  padding: '2px 9px',
                                  borderRadius: 99,
                                  background: sponsor.active !== false ? '#EDFAF3' : '#FEF2F2',
                                  color: sponsor.active !== false ? '#2D7A50' : '#DC2626',
                                  border: `1px solid ${sponsor.active !== false ? '#C8EDD8' : '#FCA5A5'}`
                                }}>
                                  {sponsor.active !== false ? 'No Carrossel' : 'Oculto'}
                                </span>
                              </div>

                              {/* Logo Frame */}
                <div style={{
                  height: 100,
                  background: '#F7F9FB',
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 12,
                  marginBottom: 16
                }}>
                  <img
                    src={sponsor.logo}
                    alt={sponsor.name}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?q=80&w=400&auto=format&fit=crop';
                    }}
                  />
                </div>

                {/* Nome e Dados */}
                <h4 style={{ fontFamily:'var(--font-serif)', fontSize:'1rem', marginBottom:4, color:'var(--text-main)' }}>
                  {sponsor.name}
                </h4>

                {sponsor.description && (
                  <p style={{ fontSize:'0.82rem', color:'var(--text-subtle)', lineHeight:1.55, marginBottom:10 }}>
                    {sponsor.description}
                  </p>
                )}

                {sponsor.websiteUrl && (
                  <a
                    href={sponsor.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.9rem',
                      color: 'var(--primary)',
                      fontWeight: 600,
                      marginBottom: 14,
                      textDecoration: 'none'
                    }}
                  >
                    <span>Visitar site</span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {/* Ações */}
              <div style={{ display:'flex', gap:8, marginTop:12, justifyContent:'flex-end' }}>
                <button
                  className="btn btn-pill"
                  style={{ padding:'5px 14px', fontSize:'0.8rem' }}
                  onClick={() => { setEditingSponsor(sponsor); setShowForm(true); }}
                >
                  <Pencil size={12} /> Editar
                </button>
                <button
                  className="btn"
                  style={{ padding:'5px 14px', fontSize:'0.8rem', background:'#FEF2F2', color:'#B91C1C', border:'1px solid #FCA5A5' }}
                  onClick={() => setDeleteTarget(sponsor)}
                >
                  <Trash2 size={12} /> Excluir
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modais */}
      <SponsorFormModal
        isOpen={showForm}
        item={editingSponsor}
        onSave={handleSave}
        onClose={() => { setShowForm(false); setEditingSponsor(null); }}
      />

      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        title={deleteTarget?.name}
        subtitle="Esta empresa parceira será removida e deixará de aparecer no carrossel da página inicial."
        onConfirm={() => { deleteSponsor(deleteTarget.id); setDeleteTarget(null); }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// ── PAINEL: DEPOIMENTOS ───────────────────────────────────────────────────────
function TabTestimonials({ openIntent, onIntentHandled }) {
  const { testimonials, testimonialsLoading, testimonialsError, reloadTestimonials, addTestimonial, updateTestimonial, deleteTestimonial } = useData();
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (openIntent?.tab !== 'testimonials') return;
    setEditingItem(null);
    setShowForm(true);
    onIntentHandled?.();
  }, [openIntent?.seq, openIntent?.tab, onIntentHandled]);

  const handleSave = async (data) => {
    try {
      if (editingItem) {
        await updateTestimonial(editingItem.id, data);
      } else {
        await addTestimonial(data);
      }
      setEditingItem(null);
      setShowForm(false);
      return true;
    } catch {
      return false;
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteTestimonial(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // O contexto já exibe o erro ao usuário.
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h2 className="admin-section-title">Depoimentos</h2>
          <p style={{ color: 'var(--text-subtle)', fontSize: '0.9rem' }}>{capitalize(pluralize(testimonials.length, 'depoimento cadastrado', 'depoimentos cadastrados'))}</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditingItem(null); setShowForm(true); }}>
          <Plus size={16} /> Novo Depoimento
        </button>
      </div>

      {testimonialsLoading ? (
        <OverviewSkeleton rows={3} />
      ) : testimonialsError ? (
        <OverviewError message={testimonialsError} onRetry={() => { reloadTestimonials().catch(() => {}); }} />
      ) : testimonials.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-subtle)' }}>
          <HeartHandshake size={40} style={{ opacity: 0.3, marginBottom: 12, display: 'block', margin: '0 auto 12px' }} />
          <p style={{ fontWeight: 600 }}>Nenhum depoimento encontrado.</p>
          <p style={{ fontSize: '0.85rem', marginTop: 4 }}>Clique em "Novo Depoimento" para adicionar.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 18 }}>
          {testimonials.map((t) => (
            <div
              key={t.id}
              style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 8px rgba(11, 25, 44, 0.04)' }}
            >
              <div style={{ height: 150, overflow: 'hidden', background: '#E2E8F0' }}>
                <img
                  src={resolveImageUrl(t.avatar)}
                  alt={`Foto de ${t.name}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={e => { e.target.style.display = 'none'; }}
                />
              </div>
              <div style={{ padding: '14px 16px' }}>
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', marginBottom: 4, lineHeight: 1.3 }}>{t.name}</h4>
                {t.role && <p style={{ fontSize: '0.85rem', color: 'var(--text-subtle)', marginBottom: 8 }}>{t.role}</p>}
                {t.text && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-body)', lineHeight: 1.55,
                    overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                    {t.text}
                  </p>
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
                  <button
                    className="btn btn-pill"
                    style={{ padding: '5px 14px', fontSize: '0.8rem' }}
                    onClick={() => { setEditingItem(t); setShowForm(true); }}
                  >
                    <Pencil size={12} /> Editar
                  </button>
                  <button
                    className="btn"
                    style={{ padding: '5px 14px', fontSize: '0.8rem', background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FCA5A5' }}
                    onClick={() => setDeleteTarget(t)}
                  >
                    <Trash2 size={12} /> Excluir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modais */}
      <TestimonialFormModal
        isOpen={showForm}
        item={editingItem}
        onSave={handleSave}
        onClose={() => { setShowForm(false); setEditingItem(null); }}
      />

      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        title={deleteTarget?.name}
        subtitle="Este depoimento será removido permanentemente da página de Depoimentos."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// ── Modal de Depoimento ───────────────────────────────────────────────────────
function TestimonialFormModal({ isOpen, item, onSave, onClose }) {
  const { backendConnected, showToast } = useData();
  const fileRef = useRef(null);
  const [form, setForm] = useState({ name: '', role: '', avatar: '', text: '' });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const setField = (key, val) => setForm(p => ({ ...p, [key]: val }));

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      name: item?.name || '',
      role: item?.role || '',
      avatar: item?.avatar ? resolveImageUrl(item.avatar) : '',
      text: item?.text || ''
    });
    setErrors({});
    setUploading(false);
    setSaving(false);
  }, [item, isOpen]);

  if (!isOpen) return null;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors(p => ({ ...p, avatar: 'Selecione um arquivo de imagem válido.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors(p => ({ ...p, avatar: 'A imagem deve ter no máximo 5 MB.' }));
      return;
    }
    if (!backendConnected) {
      showToast('Backend offline. Não é possível enviar a foto.', 'warning');
      return;
    }
    setUploading(true);
    try {
      const url = await uploadApi.upload(file);
      setField('avatar', resolveImageUrl(url));
      setErrors(p => ({ ...p, avatar: '' }));
    } catch (error) {
      setErrors(p => ({ ...p, avatar: error.message || 'Não foi possível enviar a foto.' }));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Nome é obrigatório.';
    if (!form.avatar.trim()) nextErrors.avatar = 'Adicione uma foto para o depoimento.';
    if (!form.text.trim()) nextErrors.text = 'Depoimento é obrigatório.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { focusFirstError(nextErrors); return; }
    setSaving(true);
    try {
      const saved = await onSave({
        name: form.name.trim(),
        role: form.role.trim(),
        avatar: toStoredUrl(form.avatar.trim()),
        text: form.text.trim()
      });
      if (saved !== false) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Fechar">
          <X size={20} />
        </button>
        <div className="modal-header">
          <div style={{ display:'inline-flex', alignItems:'center', gap:6, color:'#0F2A66', marginBottom:6 }}>
            <HeartHandshake size={18} /><span style={{ fontWeight:700, fontSize:'0.82rem', textTransform:'uppercase', letterSpacing:'0.08em' }}>Depoimentos</span>
          </div>
          <h3 className="modal-title">{item ? 'Editar Depoimento' : 'Novo Depoimento'}</h3>
          <p className="modal-subtitle">Depoimento exibido na página pública de Depoimentos.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label">Nome <span style={{ color: '#DC2626' }}>*</span></label>
            <input
              className="form-input"
              type="text"
              placeholder="Ex: Dona Alzira, 78 anos"
              data-field="name"
              value={form.name}
              onChange={e => {setField('name', e.target.value); setErrors(p => ({...p,name:''}));}}
            />
            <FieldError>{errors.name}</FieldError>
          </div>

          <div className="form-group">
            <label className="form-label">Papel / Ocupação</label>
            <input
              className="form-input"
              type="text"
              placeholder="Ex: Associada há 10 anos, Voluntária..."
              value={form.role}
              onChange={e => setField('role', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Foto do Depoente <span style={{ color:'#DC2626' }}>*</span></label>
            {/* Upload Direto de Imagem */}
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                style={{ display:'none' }}
                onChange={handleFileUpload}
              />
              <div
                onClick={() => fileRef.current?.click()}
                data-field="avatar"
                style={{
                  border:'2px dashed #0088FF', borderRadius:10, padding:'20px', textAlign:'center',
                  cursor:'pointer', background:'#F7F9FB', transition:'all 0.2s', marginBottom:8 }}
                onMouseEnter={e => { e.currentTarget.style.borderColor='#0F2A66'; e.currentTarget.style.background='#EBF3FC'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor='#0088FF'; e.currentTarget.style.background='#F7F9FB'; }}
              >
                <Upload size={22} color="#0F2A66" style={{ marginBottom:6 }} />
                <p style={{ fontSize:'0.88rem', color:'#0F2A66', fontWeight:700 }}>
                  {uploading ? 'Enviando foto...' : 'Escolher arquivo de imagem do computador'}
                </p>
                <p style={{ fontSize:'0.76rem', color:'#475569', marginTop:3 }}>
                  PNG, JPG, WEBP até 5MB
                </p>
              </div>
            </div>

            {form.avatar && (
              <div style={{ marginTop:12, padding:14, background:'#F7F9FB', border:'1px solid #E2E8F0', borderRadius:10, display:'flex', alignItems:'center', gap:14 }}>
                <img
                  src={resolveImageUrl(form.avatar)}
                  alt="Pré-visualização da foto"
                  style={{ width:60, height:60, objectFit:'cover', borderRadius:'50%', border:'2px solid #0F2A66' }}
                  onError={e => { e.currentTarget.style.display = 'none'; }}
                />
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:'0.82rem', fontWeight:700, color:'var(--text-main)' }}>Prévia da Foto</div>
                  <div style={{ fontSize:'0.85rem', color:'var(--text-subtle)' }}>Foto cadastrada para o depoimento.</div>
                  <button
                    type="button"
                    onClick={() => setField('avatar', '')}
                    style={{ background:'none', border:'none', color:'#DC2626', fontSize:'0.85rem', cursor:'pointer', marginTop:4, padding:0, textDecoration:'underline' }}
                  >
                    Remover foto
                  </button>
                </div>
              </div>
            )}
            <FieldError>{errors.avatar}</FieldError>
          </div>

          <div className="form-group">
            <label className="form-label">Depoimento <span style={{ color: '#DC2626' }}>*</span></label>
            <textarea
              className="form-input"
              rows={4}
              placeholder="Conte como a associação impactou a vida desta pessoa..."
              data-field="text"
              value={form.text}
              onChange={e => {setField('text', e.target.value); setErrors(p => ({...p,text:''}));}}
              style={{ resize: 'vertical', lineHeight: 1.6 }}
            />
            <FieldError>{errors.text}</FieldError>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-pill" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={uploading || saving}>
              <CheckCircle size={15} /> {saving ? 'Salvando...' : (item ? 'Salvar Alterações' : 'Adicionar Depoimento')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


// ── PAINEL: CONFIGURAÇÕES ─────────────────────────────────────────────────────
function TabSettings() {
  const { brandInfo, legacyBrandInfo, brandInfoHasRecord, updateBrandInfo } = useData();
  const [form, setForm] = useState({ ...brandInfo });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setForm({
      ...brandInfo,
      ...(brandInfoHasRecord ? {} : (legacyBrandInfo || {})),
      name: siteData.brand.name,
      subtitle: siteData.brand.subtitle,
      mission: brandInfo.mission || '',
      since: brandInfo.since || '',
    });
    setErrors({});
  }, [brandInfo, legacyBrandInfo, brandInfoHasRecord]);
  const setField = (key, val) => setForm(p => ({ ...p, [key]: val }));
  const handleSave = async (event) => {
    event?.preventDefault();
    const next = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email || '')) next.email = 'Informe um e-mail válido.';
    if ((form.phone || '').replace(/\D/g, '').length < 10) next.phone = 'Informe um telefone com pelo menos 10 dígitos.';
    if (!form.address?.trim()) next.address = 'Endereço é obrigatório.';
    if (!form.pixKey?.trim()) next.pixKey = 'Chave PIX é obrigatória.';
    setErrors(next);
    if (Object.keys(next).length) { focusFirstError(next); return; }
    setSaving(true);
    try { await updateBrandInfo(form); } catch (_) {} finally { setSaving(false); }
  };

  return (
    <div>
      <h2 className="admin-section-title">Configurações</h2>
      <p style={{ color:'var(--text-subtle)', marginBottom:28, fontSize:'0.95rem' }}>Informações da Associação.</p>

      <div style={{ background:'#fff', border:'1px solid #E2E8F0', borderRadius:16, padding:28, maxWidth: 640 }}>
        <h3 style={{ fontFamily:'var(--font-serif)', fontSize:'1.1rem', marginBottom:20, display:'flex', alignItems:'center', gap:8 }}>
          <Settings size={18} color="#0F2A66" /> Informações da Associação
        </h3>
        <form onSubmit={handleSave} noValidate>
        <div className="form-group">
          <label className="form-label">Ano de fundação</label>
          <input data-field="since" className="form-input" type="number" min="1900" max="2100" value={form.since || ''} onChange={e => setField('since', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Apresentação da Associação</label>
          <textarea data-field="mission" className="form-textarea" rows={4} value={form.mission || ''} onChange={e => setField('mission', e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">E-mail de Contato</label>
          <input data-field="email" className="form-input" type="email" value={form.email || ''} onChange={e => {setField('email', e.target.value); setErrors(p => ({...p,email:''}));}} />
          <FieldError>{errors.email}</FieldError>
        </div>
        <div className="form-group">
          <label className="form-label">Telefone</label>
          <input data-field="phone" className="form-input" type="tel" value={form.phone || ''} onChange={e => {setField('phone', e.target.value); setErrors(p => ({...p,phone:''}));}} />
          <FieldError>{errors.phone}</FieldError>
        </div>
        <div className="form-group">
          <label className="form-label">Endereço</label>
          <input data-field="address" className="form-input" type="text" value={form.address || ''} onChange={e => {setField('address', e.target.value); setErrors(p => ({...p,address:''}));}} />
          <FieldError>{errors.address}</FieldError>
        </div>
        <div className="form-group">
          <label className="form-label">Chave PIX (CNPJ) para Doações</label>
          <input data-field="pixKey" className="form-input" type="text" placeholder="00.000.000/0000-00" value={form.pixKey || ''} onChange={e => {setField('pixKey', e.target.value); setErrors(p => ({...p,pixKey:''}));}} />
          <FieldError>{errors.pixKey}</FieldError>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <CheckCircle size={15} /> {saving ? 'Salvando...' : 'Salvar Informações'}
        </button>
        </form>
      </div>
    </div>
  );
}

// ── PAINEL: ADMINISTRADORES (INTEGRADO AO BACKEND) ─────────────────────────────
function TabAdmins({ onNavigateToCreate }) {
  const { admins, fetchAdmins, addAdmin, updateAdmin, deleteAdmin, backendConnected } = useData();
  const [showModal, setShowModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [form, setForm] = useState({ username: '', cpf: '', email: '', senha: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (backendConnected) {
      fetchAdmins();
    }
  }, [backendConnected]);

  const handleOpenCreate = () => {
    if (onNavigateToCreate) {
      onNavigateToCreate();
    } else {
      setEditingAdmin(null);
      setForm({ username: '', cpf: '', email: '', senha: '' });
      setErrors({});
      setShowModal(true);
    }
  };

  const handleOpenEdit = (admin) => {
    setEditingAdmin(admin);
    setForm({ username: admin.username, cpf: admin.cpf || '', email: admin.email || '', senha: '' });
    setErrors({});
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!form.username.trim()) next.username = 'Nome de usuário é obrigatório.';
    else if (form.username.trim().length < 3 || /\s/.test(form.username.trim())) next.username = 'Informe um usuário válido, sem espaços e com 3 caracteres ou mais.';
    if (!form.email.trim()) next.email = 'E-mail é obrigatório.';
    else if (!emailRegex.test(form.email.trim())) next.email = 'Informe um e-mail válido. Ex: nome@dominio.com';
    if (!editingAdmin && !validateCPF(form.cpf)) next.cpf = 'CPF inválido.';
    if (!editingAdmin && !form.senha) next.senha = 'Senha é obrigatória.';
    else if (!validateAdminPassword(form.senha)) next.senha = 'A senha deve ter pelo menos 6 caracteres.';
    setErrors(next);
    if (Object.keys(next).length) { focusFirstError(next); return; }
    setLoading(true);
    try {
      if (editingAdmin) {
        await updateAdmin(editingAdmin.id, {
          username: form.username.trim(),
          email: form.email.trim(),
          senha: form.senha.trim() || undefined
        });
      } else {
        await addAdmin({
          username: form.username.trim(),
          cpf: form.cpf.trim(),
          email: form.email.trim(),
          senha: form.senha.trim() || undefined
        });
      }
      setShowModal(false);
      setEditingAdmin(null);
      setForm({ username: '', cpf: '', email: '', senha: '' });
    } catch (_) {}
    finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24, flexWrap:'wrap', gap:12 }}>
        <div>
          <h2 className="admin-section-title">Administradores do Sistema</h2>
          <p style={{ color:'var(--text-subtle)', fontSize:'0.9rem' }}>
            Gerenciamento de contas com permissão de acesso à área administrativa (via rota /admin).
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={16} /> Novo Administrador
        </button>
      </div>

      <div style={{ background: backendConnected ? '#F0FDF4' : '#FEF3C7', border: `1px solid ${backendConnected ? '#BBF7D0' : '#FDE68A'}`, borderRadius: 12, padding: '12px 16px', marginBottom: 24, display:'flex', alignItems:'center', gap:10 }}>
        <span style={{ fontSize:'1.1rem' }}>{backendConnected ? '🟢' : '🟠'}</span>
        <div style={{ fontSize:'0.85rem', color: backendConnected ? '#166534' : '#92400E' }}>
          <strong>{backendConnected ? 'Backend Conectado' : 'Atenção: Backend Offline'}</strong> — {backendConnected ? 'Contas de administrador são validadas com token JWT e senhas criptografadas no MySQL.' : 'Inicie o servidor backend e o MySQL para gerenciar e autenticar administradores reais.'}
        </div>
      </div>

      {admins.length === 0 ? (
        <div style={{ textAlign:'center', padding:'48px 20px', background:'#fff', border:'1px solid #E2E8F0', borderRadius:14 }}>
          <UserCheck size={36} color="#475569" style={{ margin:'0 auto 12px', display:'block' }} />
          <h4 style={{ fontWeight:700, fontSize:'1rem', marginBottom:6 }}>Nenhum administrador listado no momento</h4>
          <p style={{ fontSize:'0.85rem', color:'var(--text-subtle)', marginBottom:0 }}>
            {backendConnected ? 'Você pode cadastrar o primeiro administrador da associação clicando no botão acima.' : 'Conecte o backend para carregar os administradores do banco de dados.'}
          </p>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(300px, 1fr))', gap:14 }}>
          {admins.map(adm => (
            <div key={adm.id} style={{ background:'#fff', border:'1px solid #E2E8F0', borderRadius:14, padding:'18px 20px', boxShadow:'0 1px 4px rgba(11, 25, 44, 0.04)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:12 }}>
                <div style={{ width:40, height:40, background:'linear-gradient(135deg, #0F2A66, #0088FF)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:700 }}>
                  {adm.username.slice(0, 2).toUpperCase()}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:700, fontSize:'0.98rem', overflowWrap:'anywhere', wordBreak:'break-word' }}>{adm.username}</div>
                  <div style={{ fontSize:'0.85rem', color:'var(--text-subtle)' }}>CPF: {adm.cpf || 'Não informado'}</div>
                  <div style={{ fontSize:'0.85rem', color:'var(--text-subtle)', overflowWrap:'anywhere', wordBreak:'break-word' }}>E-mail: {adm.email || 'Não informado'}</div>
                </div>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', borderTop:'1px solid #F0F4F8', paddingTop:12 }}>
                <span style={{ fontSize:'0.82rem', background:'#F7F9FB', padding:'4px 9px', borderRadius:6, color:'var(--text-subtle)' }}>ID #{adm.id}</span>
                <div style={{ display:'flex', gap:6 }}>
                  <button className="btn btn-pill" style={{ padding:'6px 14px', fontSize:'0.85rem' }} onClick={() => handleOpenEdit(adm)}>
                    <Pencil size={12} /> Editar
                  </button>
                  <button className="btn" style={{ padding:'6px 14px', fontSize:'0.85rem', background:'#FEF2F2', color:'#B91C1C', border:'1px solid #FCA5A5' }} onClick={() => setDeleteTarget(adm)}>
                    <Trash2 size={12} /> Excluir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)} role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
              <h3 style={{ fontFamily:'var(--font-serif)', fontSize:'1.2rem' }}>
                {editingAdmin ? 'Editar Administrador' : 'Novo Administrador'}
              </h3>
              <button onClick={() => setShowModal(false)} style={{ background:'none', border:'none', cursor:'pointer' }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label">Nome de Usuário / Login *</label>
                <input data-field="username" className="form-input" type="text" placeholder="Ex: coord.maria" value={form.username} onChange={e => {setForm(p => ({ ...p, username: e.target.value })); setErrors(p => ({...p,username:''}));}} autoFocus />
                <FieldError>{errors.username}</FieldError>
              </div>
              <div className="form-group">
                <label className="form-label">E-mail *</label>
                <input data-field="email" className="form-input" type="email" placeholder="Ex: nome@dominio.com" value={form.email} onChange={e => {setForm(p => ({ ...p, email: e.target.value })); setErrors(p => ({...p,email:''}));}} autoComplete="email" />
                <FieldError>{errors.email}</FieldError>
              </div>
              {!editingAdmin && (
                <div className="form-group">
                  <label className="form-label">CPF (com ou sem pontuação) *</label>
                  <input data-field="cpf" className="form-input" type="text" placeholder="Ex: 123.456.789-00" value={form.cpf} onChange={e => {setForm(p => ({ ...p, cpf: e.target.value })); setErrors(p => ({...p,cpf:''}));}} />
                  <FieldError>{errors.cpf}</FieldError>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">{editingAdmin ? 'Nova Senha (deixe em branco para manter a atual)' : 'Senha de Acesso (opcional - padrão: 8 primeiros dígitos do CPF)'}</label>
                <input data-field="senha" className="form-input" type="password" placeholder="Mínimo 6 caracteres" value={form.senha} onChange={e => {setForm(p => ({ ...p, senha: e.target.value })); setErrors(p => ({...p,senha:''}));}} />
                <FieldError>{errors.senha}</FieldError>
              </div>
              <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:20 }}>
                <button type="button" className="btn btn-pill" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <CheckCircle size={14} /> {loading ? 'Salvando...' : (editingAdmin ? 'Salvar Alterações' : 'Cadastrar Administrador')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal isOpen={!!deleteTarget} title={deleteTarget?.username} subtitle="Esta conta de administrador será excluída do banco de dados." onConfirm={async () => { await deleteAdmin(deleteTarget.id); setDeleteTarget(null); }} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}

// ── PÁGINA PRINCIPAL DO ADMIN ─────────────────────────────────────────────────
export default function AdminPage({ onClose }) {
  const { backendConnected, backendLoading, checkBackendConnection, fetchAdmins, galleryItems, sponsors } = useData();
  const [isLoggedIn, setIsLoggedIn] = useState(() => adminApi.isAuthenticated());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submittingLogin, setSubmittingLogin] = useState(false);
  const [authView, setAuthView] = useState('login'); // 'login' | 'forgot_password' | 'reset_password'
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState(false);
  const [submittingRecovery, setSubmittingRecovery] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [resetSenha, setResetSenha] = useState('');
  const [resetConfirmar, setResetConfirmar] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [submittingReset, setSubmittingReset] = useState(false);

  useEffect(() => {
    const handleSessaoExpirada = () => {
      setIsLoggedIn(false);
      setAuthView('login');
      setLoginError('Sessão expirada. Entre novamente.');
    };

    window.addEventListener('admin-sessao-expirada', handleSessaoExpirada);
    return () => window.removeEventListener('admin-sessao-expirada', handleSessaoExpirada);
  }, []);

  // Detecta o link de redefinição de senha (?redefinir-senha=TOKEN ou /redefinir-senha?token=TOKEN)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const isResetPath = window.location.pathname.replace(/\/+$/, '') === '/redefinir-senha';
      const token = params.get('redefinir-senha') || (isResetPath ? params.get('token') : null);
      if (token) {
        setIsLoggedIn(false);
        setResetToken(token);
        setAuthView('reset_password');
      }
    } catch (_) {
      // Sem History API: ignora.
    }
  }, []);

  const handleRecoverySubmit = async (e) => {
    e.preventDefault();
    setRecoveryError('');

    const trimmed = recoveryEmail.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmed) {
      setRecoveryError('Por favor, informe seu e-mail cadastrado.');
      return;
    }
    if (!emailRegex.test(trimmed)) {
      setRecoveryError('Por favor, informe um endereço de e-mail válido.');
      return;
    }

    setSubmittingRecovery(true);
    try {
      await adminApi.solicitarRecuperacaoSenha(trimmed);
      setRecoverySuccess(true);
    } catch (err) {
      setRecoveryError(err?.message || 'Ocorreu um erro ao processar o pedido. Tente novamente mais tarde.');
    } finally {
      setSubmittingRecovery(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetError('');

    if (!resetSenha || resetSenha.length < 6) {
      setResetError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (resetSenha !== resetConfirmar) {
      setResetError('As senhas não coincidem.');
      return;
    }

    setSubmittingReset(true);
    try {
      await adminApi.redefinirSenha(resetToken, resetSenha);
      setResetSuccess(true);
    } catch (err) {
      setResetError(err?.message || 'Não foi possível redefinir a senha. O link pode ter expirado.');
    } finally {
      setSubmittingReset(false);
    }
  };

  const limparLinkRedefinicao = () => {
    try {
      window.history.replaceState({}, '', window.location.pathname);
    } catch (_) {
      // Ignora.
    }
  };
  const [activeTab, setActiveTab] = useState('overview');
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [openIntent, setOpenIntent] = useState(null);
    const menuButtonRef = useRef(null);

    const closeDrawer = useCallback(() => {
      setMobileDrawerOpen(false);
      menuButtonRef.current?.focus?.();
    }, []);

    const openSection = (tab, intent = {}) => {
      setOpenIntent({
        tab,
        mode: intent.mode || 'create',
        event: intent.event || null,
        seq: Date.now(),
      });
      setActiveTab(tab);
      setMobileDrawerOpen(false);
    };

    const editEvent = (event) => openSection('calendar', { mode: 'edit', event });
    const clearIntent = useCallback(() => setOpenIntent(null), []);

    // Lock body scroll when drawer is open
    useEffect(() => {
      if (mobileDrawerOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
      return () => { document.body.style.overflow = ''; };
    }, [mobileDrawerOpen]);

    // Close drawer on ESC and keep Tab focus inside it
    useEffect(() => {
      const handleKeyDown = (e) => {
        if (!mobileDrawerOpen) return;
        if (e.key === 'Escape') {
          closeDrawer();
          return;
        }
        if (e.key !== 'Tab') return;
        const drawer = document.getElementById('admin-mobile-drawer');
        if (!drawer) return;
        const items = Array.from(
          drawer.querySelectorAll(
            'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.getClientRects().length > 0);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [closeDrawer, mobileDrawerOpen]);

    const navItems = [
          { id: 'overview',        label: 'Visão Geral',         icon: LayoutGrid,    badge: null },
          { id: 'gallery',         label: 'Álbum de Lembranças', icon: Image,         badge: !backendLoading && backendConnected && galleryItems.length > 0 ? { text: String(galleryItems.length), type: 'purple', ariaLabel: `${galleryItems.length} ${galleryItems.length === 1 ? 'lembrança' : 'lembranças'}` } : null },
          { id: 'calendar',        label: 'Eventos',             icon: Calendar,      badge: null },
          { id: 'actions',         label: 'Ações',                icon: Activity,      badge: null },
          { id: 'admins',          label: 'Administradores',     icon: Users,         badge: null },
          { id: 'sponsors',        label: 'Patrocinadores & Parceiros', icon: Building2,   badge: !backendLoading && backendConnected && (sponsors || []).length > 0 ? { text: String(sponsors.length), type: 'gray', ariaLabel: `${sponsors.length} ${sponsors.length === 1 ? 'patrocinador' : 'patrocinadores'}` } : null },
          { id: 'testimonials',    label: 'Depoimentos',         icon: Heart,         badge: null },
          { id: 'settings',        label: 'Configurações',       icon: Settings,      badge: null },
        ];

    const tabs = [
        { id: 'overview',        label: 'Visão Geral',              icon: <LayoutDashboard size={17} /> },
        { id: 'gallery',         label: 'Álbum de Lembranças',      icon: <Images size={17} /> },
        { id: 'calendar',        label: 'Eventos',                  icon: <CalendarDays size={17} /> },
        { id: 'actions',         label: 'Ações',                    icon: <Activity size={17} /> },
        { id: 'admins',          label: 'Administradores',          icon: <UserCheck size={17} /> },
        { id: 'sponsors',        label: 'Patrocinadores & Parceiros',   icon: <Building2 size={17} /> },
        { id: 'testimonials',    label: 'Depoimentos',              icon: <HeartHandshake size={17} /> },
        { id: 'settings',        label: 'Configurações',            icon: <Settings size={17} /> },
      ];

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setSubmittingLogin(true);

    try {
      if (!backendConnected || backendLoading) {
        throw new Error('O backend precisa estar conectado para autenticar e cadastrar dados.');
      }
      await adminApi.login(username, password);
      try {
        localStorage.setItem('ami_admin_login', username.trim());
      } catch (_) {}
      await fetchAdmins();
      setIsLoggedIn(true);
    } catch (err) {
      setLoginError(err.message || 'Usuário ou senha inválidos no backend.');
    } finally {
      setSubmittingLogin(false);
    }
  };

  const handleLogout = () => {
    adminApi.logout();
    try {
      localStorage.removeItem('ami_admin_login');
    } catch (_) {}
    setIsLoggedIn(false);
  };

  // ── Tela de Login / Recuperação de Senha ──────────────────────────
  if (!isLoggedIn) {
    if (authView === 'reset_password') {
      return (
        <div className="admin-page auth-page">
          <div className="auth-card">
            {resetSuccess ? (
              <div>
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                  <div className="auth-success-icon">
                    <CheckCircle size={36} color="#fff" />
                  </div>
                  <h1 className="auth-success-title">Senha Redefinida!</h1>
                  <p className="auth-success-text">
                    Sua senha foi alterada com sucesso. Agora você pode entrar com a nova senha.
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-primary auth-button"
                  onClick={() => {
                    setAuthView('login');
                    setResetSuccess(false);
                    setResetSenha('');
                    setResetConfirmar('');
                    setResetToken('');
                    limparLinkRedefinicao();
                  }}
                >
                  <ArrowLeft size={18} />
                  <span>Ir para o Login</span>
                </button>
              </div>
            ) : (
              <div>
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                  <div className="auth-icon">
                    <KeyRound size={30} color="#fff" />
                  </div>
                  <h1 className="auth-title">Nova Senha</h1>
                  <p className="auth-subtitle">
                    Escolha uma nova senha para sua conta de administrador.
                  </p>
                </div>

                <form onSubmit={handleResetSubmit}>
                  <div className="auth-form-group">
                    <label className="form-label" htmlFor="admin-reset-senha">Nova Senha</label>
                    <div className="auth-input-wrapper">
                      <input
                        id="admin-reset-senha"
                        className="form-input"
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        value={resetSenha}
                        onChange={e => { setResetSenha(e.target.value); setResetError(''); }}
                        autoComplete="new-password"
                        required
                        autoFocus
                      />
                      <KeyRound size={18} color="var(--text-subtle, #475569)" />
                    </div>
                  </div>

                  <div className="auth-form-group">
                    <label className="form-label" htmlFor="admin-reset-confirmar">Confirmar Nova Senha</label>
                    <div className="auth-input-wrapper">
                      <input
                        id="admin-reset-confirmar"
                        className="form-input"
                        type="password"
                        placeholder="Repita a nova senha"
                        value={resetConfirmar}
                        onChange={e => { setResetConfirmar(e.target.value); setResetError(''); }}
                        autoComplete="new-password"
                        required
                      />
                      <KeyRound size={18} color="var(--text-subtle, #475569)" />
                    </div>
                  </div>

                  {resetError && (
                    <div className="auth-error">
                      <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                      <span>{resetError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary auth-button"
                    disabled={submittingReset}
                  >
                    {submittingReset ? 'Salvando...' : 'Redefinir Senha'}
                  </button>
                </form>

                <div className="auth-divider">
                  <button
                    type="button"
                    className="auth-link"
                    onClick={() => {
                      setAuthView('login');
                      setResetError('');
                      limparLinkRedefinicao();
                    }}
                  >
                    <ArrowLeft size={16} />
                    <span>Voltar para o Login</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    if (authView === 'forgot_password') {
      return (
        <div className="admin-page auth-page">
          <div className="auth-card">
            {recoverySuccess ? (
              <div>
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                  <div className="auth-success-icon">
                    <CheckCircle size={36} color="#fff" />
                  </div>
                  <h1 className="auth-success-title">E-mail Enviado!</h1>
                  <p className="auth-success-text">
                    Se o e-mail <strong>{recoveryEmail}</strong> estiver cadastrado em nossa base, você receberá em instantes as instruções e o link seguro para redefinir sua senha.
                  </p>
                </div>

                <div className="auth-tip-box">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <Mail size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Dica:</strong> Se não encontrar a mensagem na caixa de entrada em até 5 minutos, confira sua pasta de <em>Spam</em> ou <em>Lixo Eletrônico</em>.
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary auth-button"
                  onClick={() => {
                    setAuthView('login');
                    setRecoverySuccess(false);
                    setRecoveryEmail('');
                  }}
                >
                  <ArrowLeft size={18} />
                  <span>Voltar para o Login</span>
                </button>
              </div>
            ) : (
              <div>
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                  <div className="auth-icon">
                    <KeyRound size={30} color="#fff" />
                  </div>
                  <h1 className="auth-title">Recuperar Senha</h1>
                  <p className="auth-subtitle">
                    Digite seu e-mail cadastrado. Enviaremos um link seguro para você redefinir sua senha de acesso.
                  </p>
                </div>

                <form onSubmit={handleRecoverySubmit}>
                  <div className="auth-form-group">
                    <label className="form-label" htmlFor="admin-recovery-email">E-mail Cadastrado</label>
                    <div className="auth-input-wrapper">
                      <input
                        id="admin-recovery-email"
                        className="form-input"
                        type="email"
                        placeholder="admin@associacaomelhoridade.org"
                        value={recoveryEmail}
                        onChange={e => setRecoveryEmail(e.target.value)}
                        autoComplete="email"
                        required
                        autoFocus
                      />
                      <Mail size={18} color="var(--text-subtle, #475569)" />
                    </div>
                  </div>

                  {recoveryError && (
                    <div className="auth-error">
                      <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                      <span>{recoveryError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary auth-button"
                    disabled={submittingRecovery}
                  >
                    {submittingRecovery ? 'Enviando link...' : 'Enviar Link de Recuperação'}
                  </button>
                </form>

                <div className="auth-divider">
                  <button
                    type="button"
                    className="auth-link"
                    onClick={() => {
                      setAuthView('login');
                      setRecoveryError('');
                    }}
                  >
                    <ArrowLeft size={16} />
                    <span>Lembrou a senha? Fazer login</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      );
    }

    return (
      <div className="admin-page auth-page">
        <div className="auth-card">
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div className="auth-icon">
              <Shield size={30} color="#fff" />
            </div>
            <h1 className="auth-title">Área do Administrador</h1>
            <p className="auth-subtitle">
              Acesso restrito à diretoria e equipe de coordenação.
            </p>
          </div>

          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexWrap: 'wrap', gap: '8px 12px',
            padding: '8px 14px', borderRadius: 10, marginBottom: 20,
            background: backendConnected ? '#ECFDF5' : '#FFFBEB',
            border: `1px solid ${backendConnected ? '#A7F3D0' : '#FDE68A'}`,
            fontSize: '0.82rem',
            color: backendConnected ? '#065F46' : '#92400E'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: backendConnected ? '#10B981' : '#F59E0B' }} />
              <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{backendConnected ? 'Backend Conectado' : 'Backend Offline'}</span>
            </div>
            <button
              onClick={() => checkBackendConnection(false)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px', minHeight: 44, whiteSpace: 'nowrap', flexShrink: 0, color: 'inherit', display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'underline' }}
              title="Testar conexão com backend"
            >
              <RefreshCw size={12} className={backendLoading ? 'spin' : ''} />
              <span>Verificar</span>
            </button>
          </div>

          <form onSubmit={handleLogin}>
            <div className="auth-form-group">
              <label className="form-label">Usuário / CPF</label>
              <input className="form-input" type="text" placeholder="Nome de usuário ou CPF"
                value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required />
            </div>
            <div className="auth-form-group">
              <label className="form-label">Senha</label>
              <input className="form-input" type="password" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required />
              <button
                type="button"
                className="auth-link"
                style={{ marginTop: 8, display: 'block', textDecoration: 'underline' }}
                onClick={() => {
                  setAuthView('forgot_password');
                  setRecoveryError('');
                  setRecoverySuccess(false);
                }}
              >
                Esqueceu a senha?
              </button>
            </div>
            {loginError && (
              <div className="auth-error">
                <AlertTriangle size={15} /> {loginError}
              </div>
            )}

            {(!backendConnected || backendLoading) && (
              <p style={{ fontSize: '0.82rem', color: 'var(--text-subtle)', marginBottom: 16, background: '#F7F9FB', padding: '10px 14px', borderRadius: 8 }}>
                💡 O painel precisa do backend conectado{import.meta.env.PROD ? '' : ' na porta 3000'} para autenticar e salvar os dados.
              </p>
            )}

            <button type="submit" className="btn btn-primary auth-button" disabled={submittingLogin || backendLoading || !backendConnected}>
              {submittingLogin ? 'Autenticando...' : 'Entrar no Painel'}
            </button>
          </form>

          <button onClick={onClose} className="auth-footer-link">
            ← Voltar ao site
          </button>
        </div>
      </div>
    );
  }

  // ── Dashboard ──────────────────────────────────────────────────────
  return (
    <div className="admin-page">
      {/* Topbar */}
      <header className="admin-topbar">
              <div style={{ display:'flex', alignItems:'center', gap:12, flex:1, minWidth:0 }}>
                <div style={{ width:36, height:36, background:'linear-gradient(135deg, #0F2A66, #0088FF)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <Shield size={18} color="#fff" />
                </div>
                <div style={{ minWidth:0 }}>
                  <div style={{ fontWeight:700, fontSize:'0.95rem', color:'var(--text-main)' }}>Painel Administrativo</div>
                  <div style={{ fontSize:'0.8rem', color:'var(--text-subtle)' }}>Associação Qualidade de Vida</div>
                </div>
              </div>

              <div style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap', justifyContent:'flex-end' }}>
                {/* Indicador único de sistema */}
                <div
                  className="admin-system-status"
                  data-state={backendLoading ? 'checking' : backendConnected ? 'online' : 'offline'}
                  role="status"
                  aria-live="polite"
                >
                  <span className="admin-system-dot" aria-hidden="true" />
                  <span className="admin-system-label">
                    {backendLoading ? 'Verificando sistema...' : backendConnected ? 'Sistema online' : 'Sistema offline'}
                  </span>
                  {!backendLoading && !backendConnected && (
                    <span className="admin-system-detail">Verifique a conexão do servidor</span>
                  )}
                  <button
                    type="button"
                    onClick={() => checkBackendConnection(false)}
                    className="admin-system-refresh"
                    aria-label="Verificar conexão novamente"
                    title="Verificar conexão novamente"
                  >
                    <RefreshCw size={13} className={backendLoading ? 'spin' : ''} />
                  </button>
                </div>

                {/* Mobile menu button - hamburger */}
                <button
                  ref={menuButtonRef}
                  className="admin-mobile-menu-btn"
                  onClick={() => setMobileDrawerOpen(true)}
                  style={{ display:'none', background:'none', border:'none', cursor:'pointer', padding:13, minWidth:48, minHeight:48, color:'var(--text-main)' }}
                  aria-label="Abrir menu de navegação"
                  aria-expanded={mobileDrawerOpen}
                  aria-controls="admin-mobile-drawer"
                >
                  <Menu size={22} />
                </button>

                {/* Desktop only: Ver Site and Sair buttons */}
                <div className="admin-topbar-desktop-actions">
                  <a
                    className="btn btn-pill"
                    style={{ fontSize:'0.82rem', padding:'8px 14px', textDecoration:'none' }}
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink size={14} /> Ver Site
                  </a>
                  <button className="btn" style={{ background:'#FEF2F2', color:'#B91C1C', border:'1px solid #FCA5A5', fontSize:'0.82rem', padding:'8px 14px' }}
                    onClick={handleLogout}>
                    <LogOut size={14} /> Sair
                  </button>
                </div>
              </div>
            </header>

      <div className="admin-layout">
        {/* Sidebar de Navegação */}
        <aside className="admin-sidebar" role="navigation" aria-label="Painel administrativo">
          <nav style={{ display:'flex', flexDirection:'column', gap:6, flex:1 }}>
            {tabs.map(tab => (
              <button key={tab.id} className={`admin-nav-item ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
                aria-current={activeTab === tab.id ? 'page' : undefined}
                style={{ textAlign: 'left', padding: '12px 16px', fontSize: '0.9rem', gap: 12, justifyContent: 'flex-start', borderRadius: 10 }}>
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Conteúdo Principal */}
                <main className="admin-content">
                  {activeTab === 'overview' && <TabOverview onQuickAction={openSection} onEditEvent={editEvent} />}
                  {activeTab === 'gallery' && <TabGallery openIntent={openIntent} onIntentHandled={clearIntent} />}
                  {activeTab === 'calendar' && <TabCalendar openIntent={openIntent} onIntentHandled={clearIntent} />}
                  {activeTab === 'actions' && <TabActions />}
                  {activeTab === 'admins' && <TabAdmins onNavigateToCreate={() => setActiveTab('cadastrar-admin')} />}
                  {activeTab === 'cadastrar-admin' && (
                    <CadastroAdminPage onVoltar={() => setActiveTab('admins')} />
                  )}
                  {activeTab === 'sponsors' && <TabSponsors openIntent={openIntent} onIntentHandled={clearIntent} />}
                  {activeTab === 'testimonials' && <TabTestimonials openIntent={openIntent} onIntentHandled={clearIntent} />}
                  {activeTab === 'settings' && <TabSettings />}
                                  </main>
                        </div>

                        {/* Mobile Drawer Navigation */}
                                                {mobileDrawerOpen && (
                                                  <div className="admin-mobile-drawer-overlay" onClick={closeDrawer}>
                                                    <div id="admin-mobile-drawer" className="admin-mobile-drawer" role="dialog" aria-modal="true" aria-label="Menu de navegação" onClick={(e) => e.stopPropagation()}>
                                                      {/* Header do Drawer */}
                                                      <div className="admin-mobile-drawer-header">
                                                        <div className="admin-mobile-drawer-brand">
                                                          <img
                                                            src="/imagens/logo.png"
                                                            alt="Logo da Associação Qualidade de Vida"
                                                            className="admin-mobile-drawer-brand-badge"
                                                            width="36"
                                                            height="36"
                                                          />
                                                          <div className="admin-mobile-drawer-brand-text">
                                                            <span className="admin-mobile-drawer-brand-title">Associação Qualidade de Vida</span>
                                                            <span className="admin-mobile-drawer-brand-subtitle">PAINEL ADMINISTRATIVO</span>
                                                          </div>
                                                        </div>
                                                        <button className="admin-mobile-drawer-close" onClick={closeDrawer} aria-label="Fechar menu" autoFocus>
                                                          <X size={24} />
                                                        </button>
                                                      </div>

                                                      {/* Navegação */}
                                                      <nav className="admin-mobile-drawer-nav" role="navigation" aria-label="Menu administrativo">
                                                        {navItems.map(item => {
                                                          const Icon = item.icon;
                                                          const isActive = activeTab === item.id;
                                                          return (
                                                            <button
                                                              key={item.id}
                                                              className={`admin-mobile-nav-item ${isActive ? 'active' : ''}`}
                                                              onClick={() => { setActiveTab(item.id); closeDrawer(); }}
                                                              aria-current={isActive ? 'page' : undefined}
                                                            >
                                                              <Icon className="nav-icon" size={20} />
                                                              <span>{item.label}</span>
                                                              {item.badge && (
                                                                <span className={`nav-badge ${item.badge.type}`} aria-label={item.badge.ariaLabel}>{item.badge.text}</span>
                                                              )}
                                                            </button>
                                                          );
                                                        })}
                                                      </nav>

                                                      <hr className="admin-mobile-drawer-divider" />

                                                      <div className="admin-mobile-drawer-footer">
                                                        <a
                                                          className="admin-mobile-drawer-view-site"
                                                          href="/"
                                                          target="_blank"
                                                          rel="noopener noreferrer"
                                                          onClick={closeDrawer}
                                                        >
                                                          <ExternalLink size={18} /> Ver Site Público
                                                        </a>
                                                        <div className="admin-mobile-drawer-status-row">
                                                          <div className="admin-mobile-drawer-status">
                                                            <span
                                                              className="admin-mobile-drawer-status-dot"
                                                              aria-hidden="true"
                                                              style={{ background: backendConnected ? '#22c55e' : '#f59e0b' }}
                                                            ></span>
                                                            <span>{backendConnected ? 'Sistema online' : 'Sistema offline'}</span>
                                                          </div>
                                                          <button
                                                            className="admin-mobile-drawer-logout"
                                                            onClick={handleLogout}
                                                          >
                                                            <LogOut size={18} /> Sair
                                                          </button>
                                                        </div>
                                                      </div>
                                                    </div>
                                                  </div>
                                                )}
                      </div>
                    );
                  }
