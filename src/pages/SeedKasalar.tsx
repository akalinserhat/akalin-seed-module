/**
 * @akalin/seed_module - Kasalar Seed Yönetim Sayfası (SeedKasalar.tsx)
 * 
 * Başlıca Görevleri:
 * - Firma oluşturulurken veya veritabanı sıfırlanırken (seed/re-seed) kullanılacak varsayılan nakit kasa şablonlarını yönetir.
 * - @akalin/kasa_module altındaki KasaListesiPage ve KasaForm bileşenlerini inMemoryMode ile çağırarak
 *   UI tarafındaki tasarımın ve görünümün birebir aynısını sunar.
 * - Seed şubelerini (depolarVeSubeler) KasaForm'a subeOptions olarak geçirir.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import { KasaListesiPage, KasaForm } from '@akalin/kasa_module';
import { useSeedModuleService } from '../adapters/SeedModuleServiceContext';
import { DEFAULT_SEED_DATA } from '../services/seedService';
import type { IKasaSeedItem, IDepoSubelerSeedData } from '../types';
import '../styles/seedModule.css';

export function SeedKasalar() {
  const location = useLocation();
  const params = useParams();
  const navigate = useNavigate();
  const service = useSeedModuleService();

  const [selectedKasa, setSelectedKasa] = useState<IKasaSeedItem | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [seedData, setSeedData] = useState<IDepoSubelerSeedData>(DEFAULT_SEED_DATA);

  useEffect(() => {
    service.getSeedData().then((data) => {
      if (data) setSeedData(data);
    });
  }, [service]);

  const kasalarList = seedData.kasalar || DEFAULT_SEED_DATA.kasalar || [];

  const subeOptions = useMemo(() => {
    const locations = seedData.depolarVeSubeler || DEFAULT_SEED_DATA.depolarVeSubeler || [];
    const subeler = locations.filter((d) => d.tur === 3);
    const source = subeler.length > 0 ? subeler : locations;
    return source.map((s) => ({
      id: s.id,
      ad: s.ad,
      kod: s.kod
    }));
  }, [seedData.depolarVeSubeler]);

  const isYeni = location.pathname.includes('/yeni');
  const routeId = params.id ? parseInt(params.id, 10) : null;
  const isDuzenle = !!routeId && !isYeni;
  const isFormMode = isYeni || isDuzenle;

  useEffect(() => {
    if (!isFormMode) {
      if (selectedKasa) setSelectedKasa(null);
      if (isAdding) setIsAdding(false);
    }
  }, [isFormMode, selectedKasa, isAdding]);

  const targetItem = isYeni
    ? null
    : (selectedKasa || kasalarList.find((k) => Number(k.id) === routeId) || (location.state as any)?.item);

  const handleSaveKasalarMemory = (updatedItems: any[]) => {
    const nextSeedData: IDepoSubelerSeedData = {
      ...seedData,
      kasalar: updatedItems
    };
    setSeedData(nextSeedData);
    service.saveSeedData(nextSeedData);
  };

  const handleSaveSingleKasa = (formData: any) => {
    const currentList = [...kasalarList];
    let updatedList: IKasaSeedItem[];
    if (targetItem?.id) {
      updatedList = currentList.map((item) =>
        item.id === targetItem.id ? { ...item, ...formData, id: targetItem.id } : item
      );
    } else {
      const newId = currentList.length > 0 ? Math.max(...currentList.map((i) => Number(i.id) || 0)) + 1 : 1;
      updatedList = [...currentList, { ...formData, id: newId }];
    }
    handleSaveKasalarMemory(updatedList);
    setSelectedKasa(null);
    setIsAdding(false);
    navigate('/seed/kasalar');
  };

  const handleCloseForm = () => {
    setSelectedKasa(null);
    setIsAdding(false);
    navigate('/seed/kasalar');
  };

  if (isFormMode) {
    return (
      <KasaForm
        initialData={targetItem}
        inMemoryMode={true}
        subeOptions={subeOptions}
        onSaveMemory={handleSaveSingleKasa}
        onCancel={handleCloseForm}
        onSuccess={handleCloseForm}
      />
    );
  }

  return (
    <KasaListesiPage
      inMemoryMode={true}
      initialItems={kasalarList}
      onSaveMemory={handleSaveKasalarMemory}
      showBackButton={true}
      backRoute="/"
      onEditItem={(item: any) => {
        setSelectedKasa(item);
        navigate(`/seed/kasalar/${item.id}`, { state: { item } });
      }}
      onAddNewItem={() => {
        setIsAdding(true);
        navigate('/seed/kasalar/yeni');
      }}
    />
  );
}

export default SeedKasalar;
