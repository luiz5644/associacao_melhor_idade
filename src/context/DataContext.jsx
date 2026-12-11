import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { siteData } from '../data/mockData';
import {
  adminApi,
  acoesApi,
  eventosApi,
  albumApi,
  fotosApi,
  checkBackendHealth,
  adaptEventoToFrontend,
  adaptEventoToBackend,
  adaptAcaoRecorrenteToFrontend,
  adaptAlbumToFrontend,
  patrocinadoresApi,
  adaptSponsorToFrontend,
  adaptSponsorToBackend,
  toStoredUrl,
  informacoesApi,
  depoimentosApi,
  adaptDepoimentoToFrontend,
  adaptDepoimentoToBackend,
} from '../services/api';

const STORAGE_KEY_BRAND = 'ami_brand_info_v1';
const EMPTY_BRAND_INFO = {
  ...siteData.brand,
  email: '',
  address: '',
  phone: '',
  whatsapp: '',
  pixKey: '',
  neighborhood: '',
  city: '',
  state: '',
  zipCode: '',
  mapsUrl: '',
  openingHours: '',
  instagramUrl: '',
  facebookUrl: '',
  youtubeUrl: '',
  cnpj: '',
  pixKeyType: '',
  pixBeneficiary: '',
  donationMessage: '',
  mission: '',
  since: '',
};

function normalizeBrandInfo(info, current) {
  const hasOutdatedHistory = Number(info?.since) === 2005 || /desde 2005|garagem da dona alzira/i.test(info?.mission || '');
  return {
    ...current,
    ...info,
    name: info.name || current.name,
    subtitle: info.subtitle || current.subtitle,
    mission: hasOutdatedHistory ? siteData.brand.mission : (info.mission || current.mission),
    since: hasOutdatedHistory ? siteData.brand.since : (info.since || current.since),
    email: info.email || '',
    address: info.address || '',
    phone: info.phone || '',
    whatsapp: info.whatsapp || '',
    pixKey: info.pixKey || '',
    neighborhood: info.neighborhood || '',
    city: info.city || '',
    state: info.state || '',
    zipCode: info.zipCode || '',
    mapsUrl: info.mapsUrl || '',
    openingHours: info.openingHours || '',
    instagramUrl: info.instagramUrl || '',
    facebookUrl: info.facebookUrl || '',
    youtubeUrl: info.youtubeUrl || '',
    cnpj: info.cnpj || '',
    pixKeyType: info.pixKeyType || '',
    pixBeneficiary: info.pixBeneficiary || '',
    donationMessage: info.donationMessage || '',
  };
}

const DataContext = createContext(null);

export function DataProvider({ children }) {
  // Estado de conexão com backend
  const [backendConnected, setBackendConnected] = useState(false);
  const [backendLoading, setBackendLoading] = useState(true);

  // Administradores (do backend)
  const [admins, setAdmins] = useState([]);

  const [galleryItems, setGalleryItems] = useState([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [galleryError, setGalleryError] = useState('');

  const [calendarEvents, setCalendarEvents] = useState([]);
  const [calendarEventsLoading, setCalendarEventsLoading] = useState(true);
  const [calendarEventsError, setCalendarEventsError] = useState('');
  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activitiesError, setActivitiesError] = useState('');

  const [brandInfo, setBrandInfo] = useState(EMPTY_BRAND_INFO);
  const [legacyBrandInfo, setLegacyBrandInfo] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BRAND);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return null;
  });
  const [brandInfoHasRecord, setBrandInfoHasRecord] = useState(false);

  const [sponsors, setSponsors] = useState([]);
  const [sponsorsLoading, setSponsorsLoading] = useState(true);
  const [sponsorsError, setSponsorsError] = useState('');

  const [testimonials, setTestimonials] = useState([]);
  const [testimonialsLoading, setTestimonialsLoading] = useState(true);
  const [testimonialsError, setTestimonialsError] = useState('');

  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Avisa o usuário quando o backend (Render free) está "acordando" após dormir.
  useEffect(() => {
    const handleBackendStatus = (event) => {
      if (event.detail === 'acordando') {
        showToast('Acordando o servidor... isso pode levar até 1 minuto.', 'info');
      } else if (event.detail === 'acordado') {
        showToast('Servidor conectado!', 'success');
      }
    };
    window.addEventListener('backend-status', handleBackendStatus);
    return () => window.removeEventListener('backend-status', handleBackendStatus);
  }, [showToast]);

  // Limpa os exemplos de galeria salvos por versões anteriores.
  useEffect(() => {
    localStorage.removeItem('ami_gallery_items_v1');
    localStorage.removeItem('ami_sponsors_v1');
  }, []);

  const loadGalleryFromBackend = useCallback(async () => {
    const [albums, photos] = await Promise.all([albumApi.list(), fotosApi.list()]);
    const photosByAlbum = new Map();
    photos.forEach(photo => {
      const albumId = Number(photo.album_id);
      photosByAlbum.set(albumId, [...(photosByAlbum.get(albumId) || []), photo]);
    });
    return albums
      .map(album => adaptAlbumToFrontend(album, photosByAlbum.get(Number(album.id)) || []))
      .sort((a, b) => b.date.localeCompare(a.date) || b.apiId - a.apiId);
  }, []);

  const reloadGallery = useCallback(async () => {
    setGalleryLoading(true);
    setGalleryError('');
    if (!backendConnected) {
      setGalleryItems([]);
      setGalleryLoading(false);
      return [];
    }
    try {
      const items = await loadGalleryFromBackend();
      setGalleryItems(items);
      return items;
    } catch (error) {
      setGalleryItems([]);
      setGalleryError('Não foi possível carregar as lembranças. Verifique sua conexão e tente novamente.');
      throw error;
    } finally {
      setGalleryLoading(false);
    }
  }, [backendConnected, loadGalleryFromBackend]);

  const loadSponsorsFromBackend = useCallback(async () => {
    const records = await patrocinadoresApi.list();
    return records.map(adaptSponsorToFrontend);
  }, []);

  const reloadSponsors = useCallback(async () => {
    setSponsorsLoading(true);
    setSponsorsError('');
    if (!backendConnected) {
      setSponsors([]);
      setSponsorsLoading(false);
      return [];
    }
    try {
      const records = await loadSponsorsFromBackend();
      setSponsors(records);
      return records;
    } catch (error) {
      setSponsors([]);
      setSponsorsError('Não foi possível carregar os patrocinadores. Verifique sua conexão e tente novamente.');
      throw error;
    } finally {
      setSponsorsLoading(false);
    }
  }, [backendConnected, loadSponsorsFromBackend]);

  useEffect(() => {
    localStorage.removeItem('ami_calendar_events_v1');
    localStorage.removeItem('ami_calendar_highlights_v1');
  }, []);

  useEffect(() => {
    localStorage.removeItem('ami_testimonials_v1');
  }, []);

  const reloadTestimonials = useCallback(async () => {
    setTestimonialsLoading(true);
    setTestimonialsError('');
    if (!backendConnected) {
      setTestimonials([]);
      setTestimonialsLoading(false);
      return [];
    }
    try {
      const records = await depoimentosApi.list();
      const items = records.map(adaptDepoimentoToFrontend);
      setTestimonials(items);
      return items;
    } catch (error) {
      setTestimonials([]);
      setTestimonialsError('Não foi possível carregar os depoimentos. Verifique sua conexão e tente novamente.');
      throw error;
    } finally {
      setTestimonialsLoading(false);
    }
  }, [backendConnected]);

  // ── Sincronização inicial com o Backend (se ativo na porta 3000) ────
  const checkAndSyncBackend = useCallback(async (silent = false) => {
    setBackendLoading(true);
    setCalendarEventsLoading(true);
    setCalendarEventsError('');
    setActivitiesLoading(true);
    setActivitiesError('');
    setGalleryLoading(true);
    setGalleryError('');
    setSponsorsLoading(true);
    setSponsorsError('');
    setTestimonialsLoading(true);
    setTestimonialsError('');
    try {
      const isOnline = await checkBackendHealth();
      setBackendConnected(isOnline);

      if (isOnline) {
        try {
          const info = await informacoesApi.get();
          const hasRecord = Boolean(info && Object.keys(info).length);
          setBrandInfoHasRecord(hasRecord);
          if (hasRecord) {
            setBrandInfo(current => normalizeBrandInfo(info, current));
            setLegacyBrandInfo(null);
          } else {
            setBrandInfo(EMPTY_BRAND_INFO);
            try {
              const old = localStorage.getItem(STORAGE_KEY_BRAND);
              setLegacyBrandInfo(old ? JSON.parse(old) : null);
            } catch (_) { setLegacyBrandInfo(null); }
          }
        } catch (err) {
          console.warn('[Backend] Erro ao carregar informações:', err);
          setBrandInfo(EMPTY_BRAND_INFO);
        }
        try {
          setGalleryItems(await loadGalleryFromBackend());
          setGalleryError('');
        } catch (err) {
          setGalleryItems([]);
          setGalleryError('Não foi possível carregar as lembranças. Verifique sua conexão e tente novamente.');
          console.warn('[Backend] Erro ao carregar álbuns e fotos:', err);
        } finally {
          setGalleryLoading(false);
        }

        try {
          setSponsors(await loadSponsorsFromBackend());
          setSponsorsError('');
        } catch (err) {
          setSponsors([]);
          setSponsorsError('Não foi possível carregar os patrocinadores. Verifique sua conexão e tente novamente.');
          console.warn('[Backend] Erro ao carregar patrocinadores:', err);
        } finally {
          setSponsorsLoading(false);
        }

        try {
          const records = await depoimentosApi.list();
          setTestimonials(records.map(adaptDepoimentoToFrontend));
          setTestimonialsError('');
        } catch (err) {
          setTestimonials([]);
          setTestimonialsError('Não foi possível carregar os depoimentos. Verifique sua conexão e tente novamente.');
          console.warn('[Backend] Erro ao carregar depoimentos:', err);
        } finally {
          setTestimonialsLoading(false);
        }

        // Carrega eventos do calendário e ações recorrentes separadamente.
        try {
          const events = await eventosApi.list();
          setCalendarEvents(Array.isArray(events) ? events.map(adaptEventoToFrontend) : []);
          setCalendarEventsError('');
        } catch (err) {
          setCalendarEvents([]);
          setCalendarEventsError('Não foi possível carregar os próximos encontros. Verifique sua conexão e tente novamente.');
          console.warn('[Backend] Erro ao carregar eventos:', err);
        } finally {
          setCalendarEventsLoading(false);
        }
        try {
          const actions = await acoesApi.list();
          setActivities(Array.isArray(actions) ? actions.map(adaptAcaoRecorrenteToFrontend) : []);
          setActivitiesError('');
        } catch (err) {
          setActivities([]);
          setActivitiesError(err.message || 'Não foi possível carregar as ações.');
          console.warn('[Backend] Erro ao carregar ações:', err);
        } finally {
          setActivitiesLoading(false);
        }

        if (!silent) {
          showToast('Conectado ao servidor com sucesso!', 'success');
        }
      } else {
        setGalleryItems([]);
        setGalleryError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
        setCalendarEvents([]);
        setCalendarEventsLoading(false);
        setCalendarEventsError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
        setActivities([]);
        setActivitiesError('Backend desconectado. Não foi possível carregar as ações.');
        setSponsors([]);
        setSponsorsError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
        setTestimonials([]);
        setTestimonialsError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
        setBrandInfo(EMPTY_BRAND_INFO);
        if (!silent) {
          showToast('Backend offline. Operando em modo de dados locais.', 'info');
        }
      }
    } catch (err) {
      setBackendConnected(false);
      setGalleryItems([]);
      setGalleryError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
      setCalendarEvents([]);
      setCalendarEventsLoading(false);
      setCalendarEventsError('Não foi possível carregar os próximos encontros. Verifique sua conexão e tente novamente.');
      setActivities([]);
      setActivitiesError('Não foi possível conectar ao backend para carregar as ações.');
      setSponsors([]);
      setSponsorsError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
      setTestimonials([]);
      setTestimonialsError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
      if (!silent) {
        showToast('Backend inacessível. Usando armazenamento local.', 'info');
      }
    } finally {
      setCalendarEventsLoading(false);
      setActivitiesLoading(false);
      setGalleryLoading(false);
      setSponsorsLoading(false);
      setTestimonialsLoading(false);
      setBackendLoading(false);
    }
  }, [loadGalleryFromBackend, loadSponsorsFromBackend, showToast]);

  useEffect(() => {
    checkAndSyncBackend(true);
  }, []);

  // ── Gestão de Administradores (Backend) ────────────────────────────
  const fetchAdmins = useCallback(async () => {
    if (!backendConnected) return [];
    try {
      const data = await adminApi.list();
      setAdmins(data);
      return data;
    } catch (err) {
      console.warn('Erro ao listar administradores:', err);
      return [];
    }
  }, [backendConnected]);

  const addAdmin = async (data) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível cadastrar admin no banco.', 'warning');
      return;
    }
    try {
      await adminApi.create(data);
      await fetchAdmins();
      showToast('Administrador cadastrado com sucesso!', 'success');
    } catch (err) {
      showToast(err.message || 'Erro ao cadastrar administrador', 'warning');
      throw err;
    }
  };

  const updateAdmin = async (id, data) => {
    if (!backendConnected) return;
    try {
      await adminApi.update(id, data);
      await fetchAdmins();
      showToast('Administrador atualizado com sucesso!', 'info');
    } catch (err) {
      showToast(err.message || 'Erro ao atualizar administrador', 'warning');
      throw err;
    }
  };

  const deleteAdmin = async (id) => {
    if (!backendConnected) return;
    try {
      await adminApi.delete(id);
      await fetchAdmins();
      showToast('Administrador removido com sucesso!', 'warning');
    } catch (err) {
      showToast(err.message || 'Erro ao remover administrador', 'warning');
      throw err;
    }
  };

  // ── CRUD: Álbum de Lembranças (Galeria) ─────────────────────────────
  const addGalleryItem = async (itemData) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível salvar lembranças no banco.', 'warning');
      return;
    }
    const today = new Date();
    const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const photos = Array.isArray(itemData.photos) && itemData.photos.length > 0
      ? itemData.photos
      : [itemData.image].filter(Boolean);
    let albumId;
    const createdPhotoIds = [];
    try {
      const createdAlbum = await albumApi.create({
        titulo: itemData.title.trim(),
        description: itemData.description || '',
        date: itemData.date || localDate,
      });
      albumId = Number(createdAlbum.id);
      if (!Number.isInteger(albumId) || albumId <= 0) throw new Error('O backend não retornou o ID do álbum.');

      for (const [index, url] of photos.entries()) {
        const createdPhoto = await fotosApi.create({
          album_id: albumId,
          url_imagem: toStoredUrl(url),
          eh_capa: index === 0,
        });
        createdPhotoIds.push(Number(createdPhoto.id));
      }
      await reloadGallery();
      showToast('Lembrança adicionada ao álbum com sucesso!', 'success');
    } catch (error) {
      for (const photoId of createdPhotoIds) {
        if (Number.isInteger(photoId) && photoId > 0) {
          try { await fotosApi.delete(photoId); } catch (_) {}
        }
      }
      if (albumId) {
        try { await albumApi.delete(albumId); } catch (_) {}
      }
      try { await reloadGallery(); } catch (_) { setGalleryItems([]); }
      showToast(error.message || 'Erro ao salvar lembrança no backend.', 'warning');
    }
  };

  const updateGalleryItem = async (id, updatedData) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível atualizar lembranças no banco.', 'warning');
      return;
    }
    const item = galleryItems.find(entry => entry.id === id || entry.apiId === id);
    const albumId = Number(item?.apiId ?? String(id).replace(/^alb-/, ''));
    if (!item || !Number.isInteger(albumId) || albumId <= 0) return;

    const photos = Array.isArray(updatedData.photos) && updatedData.photos.length > 0
      ? updatedData.photos
      : [updatedData.image].filter(Boolean);
    const desiredUrls = photos.map(toStoredUrl);
    const unusedRecords = new Set((item.photoRecords || []).map(record => record.id));
    try {
      await albumApi.update(albumId, {
        titulo: updatedData.title.trim(),
        description: updatedData.description || '',
        date: updatedData.date || item.date,
      });

      for (const [index, url] of desiredUrls.entries()) {
        const matchingRecord = (item.photoRecords || []).find(record =>
          unusedRecords.has(record.id) && record.url === url
        );
        const isCover = index === 0;
        if (matchingRecord) {
          unusedRecords.delete(matchingRecord.id);
          if (matchingRecord.isCover !== isCover) {
            await fotosApi.update(matchingRecord.id, { album_id: albumId, url_imagem: url, eh_capa: isCover });
          }
        } else {
          await fotosApi.create({ album_id: albumId, url_imagem: url, eh_capa: isCover });
        }
      }

      for (const recordId of unusedRecords) await fotosApi.delete(recordId);
      await reloadGallery();
      showToast('Lembrança atualizada com sucesso!', 'info');
    } catch (error) {
      try { await reloadGallery(); } catch (_) { setGalleryItems([]); }
      showToast(error.message || 'Erro ao atualizar lembrança no backend.', 'warning');
    }
  };

  const deleteGalleryItem = async (id) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível remover lembranças do banco.', 'warning');
      return;
    }
    const item = galleryItems.find(entry => entry.id === id || entry.apiId === id);
    const albumId = Number(item?.apiId ?? String(id).replace(/^alb-/, ''));
    if (!item || !Number.isInteger(albumId) || albumId <= 0) return;
    try {
      for (const record of item.photoRecords || []) await fotosApi.delete(record.id);
      await albumApi.delete(albumId);
      await reloadGallery();
      showToast('Lembrança removida do álbum.', 'warning');
    } catch (error) {
      try { await reloadGallery(); } catch (_) { setGalleryItems([]); }
      showToast(error.message || 'Erro ao remover lembrança do backend.', 'warning');
    }
  };

  // ── CRUD: Calendário de Ações (Integrado com Backend) ──────────
  const reloadCalendarEvents = useCallback(async () => {
    if (!backendConnected) {
      setCalendarEvents([]);
      setCalendarEventsError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
      return [];
    }
    setCalendarEventsLoading(true);
    setCalendarEventsError('');
    try {
      const events = await eventosApi.list();
      const items = Array.isArray(events) ? events.map(adaptEventoToFrontend) : [];
      setCalendarEvents(items);
      return items;
    } catch (error) {
      setCalendarEvents([]);
      setCalendarEventsError('Não foi possível carregar os próximos encontros. Verifique sua conexão e tente novamente.');
      throw error;
    } finally {
      setCalendarEventsLoading(false);
    }
  }, [backendConnected]);

  const addCalendarEvent = async (eventData) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível cadastrar ação no banco.', 'warning');
      return;
    }
    const newEvent = {
      year: parseInt(eventData.year || 2026, 10),
      month: parseInt(eventData.month !== undefined ? eventData.month : 9, 10),
      day: parseInt(eventData.day || 1, 10),
      time: eventData.time || '14:00',
      title: eventData.title.trim(),
      desc: eventData.desc || '',
      location: eventData.location || 'Sede da Associação',
      isHighlight: Boolean(eventData.isHighlight),
      status: eventData.status || 'ativo',
    };

    try {
      await eventosApi.create(adaptEventoToBackend(newEvent));
      const events = await eventosApi.list();
      setCalendarEvents(Array.isArray(events) ? events.map(adaptEventoToFrontend) : []);
      showToast('Ação salva com sucesso no banco de dados!', 'success');
    } catch (err) {
      showToast(err.message || 'Erro ao cadastrar ação no backend.', 'warning');
    }
  };

  const updateCalendarEvent = async (id, updatedData) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível atualizar ação no banco.', 'warning');
      return;
    }
    const event = calendarEvents.find(item => item.id === id || item.apiId === id);
    const numericId = Number(event?.apiId ?? id);
    if (!Number.isInteger(numericId) || numericId <= 0) return;
    try {
      await eventosApi.update(numericId, adaptEventoToBackend({ ...event, ...updatedData, id: numericId }));
      const events = await eventosApi.list();
      setCalendarEvents(Array.isArray(events) ? events.map(adaptEventoToFrontend) : []);
      showToast('Ação atualizada com sucesso no backend!', 'info');
    } catch (err) {
      showToast(err.message || 'Erro ao atualizar ação no backend.', 'warning');
    }
  };

  const deleteCalendarEvent = async (id) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível remover ação do banco.', 'warning');
      return;
    }
    const event = calendarEvents.find(item => item.id === id || item.apiId === id);
    const numericId = Number(event?.apiId ?? id);
    if (!Number.isInteger(numericId) || numericId <= 0) return;
    try {
      await eventosApi.delete(numericId);
      const events = await eventosApi.list();
      setCalendarEvents(Array.isArray(events) ? events.map(adaptEventoToFrontend) : []);
      showToast('Ação excluída com sucesso do backend!', 'warning');
    } catch (err) {
      showToast(err.message || 'Erro ao remover ação do backend.', 'warning');
    }
  };

  const reloadActivities = useCallback(async () => {
    if (!backendConnected) {
      setActivities([]);
      setActivitiesError('Backend desconectado. Não foi possível carregar as ações.');
      return [];
    }
    setActivitiesLoading(true);
    setActivitiesError('');
    try {
      const records = await acoesApi.list();
      const items = Array.isArray(records) ? records.map(adaptAcaoRecorrenteToFrontend) : [];
      setActivities(items);
      return items;
    } catch (error) {
      setActivities([]);
      setActivitiesError(error.message || 'Não foi possível carregar as ações.');
      throw error;
    } finally {
      setActivitiesLoading(false);
    }
  }, [backendConnected]);

  const addActivity = async (data) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível cadastrar ação no banco.', 'warning');
      throw new Error('Backend offline');
    }
    try {
      await acoesApi.create({
        titulo: data.title.trim(), dia_semana: data.days.trim(),
        horario_inicio: data.startTime, horario_fim: data.endTime,
        local: data.location.trim(), responsavel: data.responsible.trim(),
        url_imagem: toStoredUrl(data.image || ''),
        descricao_curta: data.description.trim(), orientacoes: data.details.trim(),
      });
      await reloadActivities();
      showToast('Ação cadastrada com sucesso!', 'success');
    } catch (error) {
      showToast(error.message || 'Erro ao cadastrar ação.', 'warning');
      throw error;
    }
  };

  const updateActivity = async (id, data) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível atualizar ação no banco.', 'warning');
      throw new Error('Backend offline');
    }
    const current = activities.find(item => item.id === id || item.apiId === id);
    const apiId = Number(current?.apiId ?? id);
    if (!Number.isInteger(apiId) || apiId <= 0) throw new Error('Ação inválida.');
    try {
      await acoesApi.update(apiId, {
        titulo: data.title.trim(), dia_semana: data.days.trim(),
        horario_inicio: data.startTime, horario_fim: data.endTime,
        local: data.location.trim(), responsavel: data.responsible.trim(),
        url_imagem: toStoredUrl(data.image || ''),
        descricao_curta: data.description.trim(), orientacoes: data.details.trim(),
      });
      await reloadActivities();
      showToast('Ação atualizada com sucesso!', 'info');
    } catch (error) {
      showToast(error.message || 'Erro ao atualizar ação.', 'warning');
      throw error;
    }
  };

  const deleteActivity = async (id) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível excluir ação do banco.', 'warning');
      return;
    }
    const current = activities.find(item => item.id === id || item.apiId === id);
    const apiId = Number(current?.apiId ?? id);
    if (!Number.isInteger(apiId) || apiId <= 0) return;
    try {
      await acoesApi.delete(apiId);
      await reloadActivities();
      showToast('Ação excluída com sucesso.', 'warning');
    } catch (error) {
      showToast(error.message || 'Erro ao excluir ação.', 'warning');
      throw error;
    }
  };

  // ── CRUD: Patrocinadores & Parceiros ─────────────────────────────
  const addSponsor = async (sponsorData) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível cadastrar patrocinador no banco.', 'warning');
      return;
    }
    const normalized = {
      ...sponsorData,
      name: sponsorData.name.trim(),
      websiteUrl: sponsorData.websiteUrl ? (sponsorData.websiteUrl.startsWith('http') ? sponsorData.websiteUrl : `https://${sponsorData.websiteUrl}`) : '',
      description: sponsorData.description ? sponsorData.description.trim() : '',
      active: sponsorData.active !== undefined ? Boolean(sponsorData.active) : true,
    };
    try {
      await patrocinadoresApi.create(adaptSponsorToBackend(normalized));
      await reloadSponsors();
      showToast(`Patrocinador "${normalized.name}" cadastrado com sucesso!`, 'success');
    } catch (error) {
      showToast(error.message || 'Erro ao cadastrar patrocinador no backend.', 'warning');
    }
  };

  const updateSponsor = async (id, updatedData) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível atualizar patrocinador no banco.', 'warning');
      return;
    }
    const current = sponsors.find(sponsor => sponsor.id === id || sponsor.apiId === id);
    const apiId = Number(current?.apiId ?? String(id).replace(/^spn-/, ''));
    if (!current || !Number.isInteger(apiId) || apiId <= 0) return;
    const normalized = {
      ...current,
      ...updatedData,
      name: updatedData.name ? updatedData.name.trim() : current.name,
      websiteUrl: updatedData.websiteUrl ? (updatedData.websiteUrl.startsWith('http') ? updatedData.websiteUrl : `https://${updatedData.websiteUrl}`) : '',
      description: updatedData.description !== undefined ? updatedData.description.trim() : current.description,
      active: updatedData.active !== undefined ? Boolean(updatedData.active) : current.active,
    };
    try {
      await patrocinadoresApi.update(apiId, adaptSponsorToBackend(normalized));
      await reloadSponsors();
      showToast('Dados do patrocinador atualizados com sucesso!', 'info');
    } catch (error) {
      showToast(error.message || 'Erro ao atualizar patrocinador no backend.', 'warning');
    }
  };

  const deleteSponsor = async (id) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível remover patrocinador do banco.', 'warning');
      return;
    }
    const current = sponsors.find(sponsor => sponsor.id === id || sponsor.apiId === id);
    const apiId = Number(current?.apiId ?? String(id).replace(/^spn-/, ''));
    if (!current || !Number.isInteger(apiId) || apiId <= 0) return;
    try {
      await patrocinadoresApi.delete(apiId);
      await reloadSponsors();
      showToast('Patrocinador removido com sucesso.', 'warning');
    } catch (error) {
      showToast(error.message || 'Erro ao remover patrocinador do backend.', 'warning');
    }
  };

  // ── CRUD: Depoimentos ─────────────────────────────────────────────
  const addTestimonial = async (testimonialData) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível cadastrar depoimento no banco.', 'warning');
      throw new Error('Backend offline');
    }
    try {
      await depoimentosApi.create(adaptDepoimentoToBackend(testimonialData));
      await reloadTestimonials();
      showToast('Depoimento adicionado com sucesso!', 'success');
    } catch (error) {
      showToast(error.message || 'Erro ao cadastrar depoimento.', 'warning');
      throw error;
    }
  };

  const updateTestimonial = async (id, updatedData) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível atualizar depoimento no banco.', 'warning');
      throw new Error('Backend offline');
    }
    const current = testimonials.find(item => item.id === id || item.apiId === id);
    const apiId = Number(current?.apiId ?? String(id).replace(/^test-/, ''));
    if (!current || !Number.isInteger(apiId) || apiId <= 0) throw new Error('Depoimento inválido.');
    try {
      await depoimentosApi.update(apiId, adaptDepoimentoToBackend({ ...current, ...updatedData }));
      await reloadTestimonials();
      showToast('Depoimento atualizado com sucesso!', 'info');
    } catch (error) {
      showToast(error.message || 'Erro ao atualizar depoimento.', 'warning');
      throw error;
    }
  };

  const deleteTestimonial = async (id) => {
    if (!backendConnected) {
      showToast('Backend offline. Não é possível remover depoimento do banco.', 'warning');
      throw new Error('Backend offline');
    }
    const current = testimonials.find(item => item.id === id || item.apiId === id);
    const apiId = Number(current?.apiId ?? String(id).replace(/^test-/, ''));
    if (!current || !Number.isInteger(apiId) || apiId <= 0) throw new Error('Depoimento inválido.');
    try {
      await depoimentosApi.delete(apiId);
      await reloadTestimonials();
      showToast('Depoimento removido.', 'warning');
    } catch (error) {
      showToast(error.message || 'Erro ao remover depoimento.', 'warning');
      throw error;
    }
  };

  const updateBrandInfo = async (newInfo) => {
    if (!backendConnected) {
      showToast('Backend offline. As informações não foram alteradas.', 'warning');
      throw new Error('Backend offline');
    }
    try {
      await informacoesApi.update({
        name: newInfo.name,
        subtitle: newInfo.subtitle,
        email: newInfo.email,
        phone: newInfo.phone,
        whatsapp: newInfo.whatsapp,
        address: newInfo.address,
        pixKey: newInfo.pixKey,
        neighborhood: newInfo.neighborhood,
        city: newInfo.city,
        state: newInfo.state,
        zipCode: newInfo.zipCode,
        mapsUrl: newInfo.mapsUrl,
        openingHours: newInfo.openingHours,
        instagramUrl: newInfo.instagramUrl,
        facebookUrl: newInfo.facebookUrl,
        youtubeUrl: newInfo.youtubeUrl,
        cnpj: newInfo.cnpj,
        pixKeyType: newInfo.pixKeyType,
        pixBeneficiary: newInfo.pixBeneficiary,
        donationMessage: newInfo.donationMessage,
        mission: newInfo.mission,
        since: Number(newInfo.since) || undefined,
      });
      const refreshed = await informacoesApi.get();
      setBrandInfo(current => normalizeBrandInfo(refreshed || {}, current));
      setBrandInfoHasRecord(Boolean(Object.keys(refreshed || {}).length));
      setLegacyBrandInfo(null);
      localStorage.removeItem(STORAGE_KEY_BRAND);
      showToast('Informações da Associação salvas com sucesso!', 'success');
    } catch (error) {
      showToast(error.message || 'Erro ao salvar informações da Associação.', 'warning');
      throw error;
    }
  };

  const resetToDefaultData = () => {
    [STORAGE_KEY_BRAND, 'ami_testimonials_v1']
      .forEach(k => localStorage.removeItem(k));
    setCalendarEvents([]);
    setBrandInfo(EMPTY_BRAND_INFO);
    setTestimonials([]);
    showToast('Dados restaurados para o padrão original!', 'info');
  };

  return (
    <DataContext.Provider value={{
      // Status Backend
      backendConnected,
      backendLoading,
      checkBackendConnection: checkAndSyncBackend,

      // Administradores
      admins,
      fetchAdmins,
      addAdmin,
      updateAdmin,
      deleteAdmin,

      // Entidades
      galleryItems, galleryLoading, galleryError,
      calendarEvents, calendarEventsLoading, calendarEventsError,
      activities, activitiesLoading, activitiesError,
      brandInfo, legacyBrandInfo, brandInfoHasRecord,
      sponsors, sponsorsLoading, sponsorsError,
      testimonials, testimonialsLoading, testimonialsError,
      toast,
      reloadGallery,
      addGalleryItem, updateGalleryItem, deleteGalleryItem,
      reloadCalendarEvents,
      addCalendarEvent, updateCalendarEvent, deleteCalendarEvent,
      reloadActivities, addActivity, updateActivity, deleteActivity,
      reloadSponsors, addSponsor, updateSponsor, deleteSponsor,
      reloadTestimonials, addTestimonial, updateTestimonial, deleteTestimonial,
      updateBrandInfo, resetToDefaultData, showToast
    }}>
      {children}
      {toast && (
        <div className={`toast-notification toast-${toast.type}`} key={toast.id} role="status">
          <span className="toast-icon">
            {toast.type === 'success' && '✓'}
            {toast.type === 'info' && 'ℹ'}
            {toast.type === 'warning' && '⚠'}
          </span>
          <span className="toast-text">{toast.message}</span>
          <button className="toast-close" onClick={() => setToast(null)} aria-label="Fechar">×</button>
        </div>
      )}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData deve ser utilizado dentro de um DataProvider');
  return context;
}
