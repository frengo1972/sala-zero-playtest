// I cinque quartieri della città sospesa: colori, luce, architettura e accordi. Solo dati.
// spento = due tinte (ombra, luce) con cui il quartiere appare prima che suonino le campane: chiare, mai nere.
export const LUNGO = 1000;            // metri per quartiere
export const GRANDE = 5 * LUNGO;      // qui aspetta la Grande Campana
export const QUARTIERI = [
  { nome: 'Borgo', motto: 'Le campane dell’alba', id: 'borgo',
    alto: '#4f8fd0', medio: '#f7c9a8', basso: '#ffe9c4', sole: '#fff0cf', dirSole: [-.42, .30, 1], luce: '#ffe2b8', ombra: '#7d7fc0', nubi: ['#ffd9c2', '#fff6e8', '#b99fd0'], spento: ['#666da0', '#d6cfe2'],
    muri: ['#f3b48a', '#f7d9a6', '#e98f7a', '#f5ead2', '#d9775f', '#f2c1b0'], tetti: ['#c9553d', '#b8472f', '#d86b45'], accenti: ['#1fa3a0', '#2f6fb7', '#e8486b'], verde: '#4f9a5b', onda: '#fff3d6', stelle: 0, aurora: 0, pulviscolo: '#ffd0c8',
    bpm: 168, accordi: [[43, 59, 62, 66, 69], [45, 57, 61, 64, 71], [47, 57, 62, 66, 69], [42, 57, 61, 64, 69]], scala: [62, 64, 66, 69, 71] },
  { nome: 'Giardini', motto: 'Serre e fiori giganti', id: 'giardini',
    alto: '#2f8fcf', medio: '#a9e4e6', basso: '#eafbe0', sole: '#ffffff', dirSole: [.35, .62, 1], luce: '#fff6d8', ombra: '#4f86a8', nubi: ['#d8f3ee', '#ffffff', '#8cc4d8'], spento: ['#56809c', '#cfe0e2'],
    muri: ['#f4f1e4', '#d7efe0', '#bfe3d8', '#fbe3da'], tetti: ['#3f9c8b', '#5bb7a2', '#2f7f7a'], accenti: ['#ff5f8f', '#ffa24d', '#8a5cf0'], verde: '#3fae5a', onda: '#eaffd8', stelle: 0, aurora: 0, pulviscolo: '#fff8b0',
    bpm: 170, accordi: [[41, 57, 60, 64, 67], [43, 55, 59, 62, 69], [40, 55, 59, 62, 67], [45, 55, 60, 64, 67]], scala: [60, 62, 64, 67, 69] },
  { nome: 'Cantiere', motto: 'Gru contro il tramonto', id: 'cantiere',
    alto: '#5b3a78', medio: '#f0713f', basso: '#ffc25e', sole: '#ffe08a', dirSole: [.12, .14, 1], luce: '#ffb46b', ombra: '#6a3f78', nubi: ['#f58a55', '#ffd08a', '#7c4684'], spento: ['#54486f', '#c9aeb2'],
    muri: ['#e0664a', '#38517a', '#f0a24a', '#c8475a', '#e9d8bc'], tetti: ['#29406b', '#8c2f4a', '#f2b33d'], accenti: ['#19c0b5', '#f6e27a', '#2b9be0'], verde: '#6f8f4a', onda: '#ffe6b0', stelle: .15, aurora: 0, pulviscolo: '#ffc46b',
    bpm: 172, accordi: [[45, 57, 60, 64, 71], [41, 57, 60, 64, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]], scala: [57, 60, 62, 64, 67] },
  { nome: 'Luminarie', motto: 'Mille lanterne nella notte', id: 'luminarie',
    alto: '#0c1440', medio: '#27408a', basso: '#5a7fc4', sole: '#eaf2ff', dirSole: [-.35, .42, 1], luce: '#9fc0ff', ombra: '#26306e', nubi: ['#3a5196', '#8fb0ea', '#18235c'], spento: ['#26345f', '#7f90bd'],
    muri: ['#3c4c94', '#54408f', '#2d5f92', '#6d4a92'], tetti: ['#1d2a5e', '#352663', '#174a63'], accenti: ['#ff7a3d', '#ff4f7d', '#36d6c8'], verde: '#2f7a78', onda: '#ffd9b0', stelle: 1, aurora: 0, pulviscolo: '#ffb060',
    bpm: 174, accordi: [[38, 57, 60, 64, 65], [46, 57, 60, 62, 65], [41, 57, 60, 64, 67], [48, 55, 60, 62, 67]], scala: [60, 62, 65, 67, 69] },
  { nome: 'Aurora', motto: 'Dove il suono si è fermato', id: 'aurora',
    alto: '#081c33', medio: '#14566a', basso: '#8fe0cf', sole: '#d8fff2', dirSole: [.25, .22, 1], luce: '#c8fff0', ombra: '#2a5a86', nubi: ['#6fc4c4', '#e0fff6', '#2a5f86'], spento: ['#33536f', '#a9c3cc'],
    muri: ['#c8eef0', '#8fd0e0', '#e6f7f4', '#a9b8ec'], tetti: ['#4a7fd0', '#5fd0c0', '#8a78e0'], accenti: ['#ff6fa8', '#8a6cf5', '#3fe0b0'], verde: '#58c8a8', onda: '#e0fff4', stelle: .8, aurora: 1, pulviscolo: '#d8fff6',
    bpm: 176, accordi: [[40, 59, 62, 66, 67], [36, 59, 64, 66, 67], [43, 57, 62, 66, 71], [38, 57, 62, 64, 66]], scala: [62, 64, 66, 67, 71] },
];
// Dopo la Grande Campana la città ricomincia, più veloce.
export const quale = s => Math.floor(Math.max(0, s) / LUNGO) % QUARTIERI.length;
