// Props contoh untuk Remotion Studio / pratinjau ketika belum ada proyek.
import type {PropsVideo, DesainKarakter} from '../shared/tipe';
import {normalisasi} from '../shared/storyboard';
import {susunProps} from '../shared/waktu';

const raka: DesainKarakter = {
  id: 'raka', nama: 'Raka', kulit: '#e0a878', rambut: '#2a1b14', gayaRambut: 'acak', baju: '#a9825a', bajuAksen: '#6b4a2e',
  celana: '#4b3a2a', sepatu: '#3a2618', sabuk: '#7a2e22', ikatKepala: '#c0392b', tambalan: true, mata: '#4a2c17',
};

const sb = normalisasi({
  judul: 'Contoh Kamar Editor',
  gaya: 'kultivasi',
  karakter: ['raka'],
  adegan: [
    {id: 'a1', narasi: 'Di sebuah desa kecil, hiduplah pemuda bernama Raka.', latar: 'desa', waktu: 'pagi', karakter: [{id: 'raka', x: 0.5, ekspresi: 'senang', aksi: 'bicara', bicara: true}], kamera: {gerak: 'zoom-in'}, transisi: 'pudar', partikel: 'debu'} as never,
  ],
});

export const propsDemo: PropsVideo = susunProps({storyboard: sb, desain: {raka}, baseUrl: '', amplitudo: {}});
