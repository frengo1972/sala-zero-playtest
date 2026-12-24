export const COME = `
<p>Vortice parte da pochi dati: quanto gira l’aria, quanto è largo il vortice, quanto è umida l’aria. Vento, pressione, imbuto, polvere e danni nascono tutti dallo stesso campo. L’erba, l’auto e i tetti lo leggono punto per punto.</p>
<h3>1. Il vento attorno al centro</h3>
<div class="formula">V(R) = V<sub>m</sub> √2 R ⁄ √(1 + R⁴) &nbsp;&nbsp;&nbsp; R = r ⁄ r<sub>m</sub></div>
<p>È il profilo di Vatistas. Al centro l’aria è quasi ferma, il vento cresce fino al raggio <i>r<sub>m</sub></i> e poi cala allontanandosi. Al vento che gira si somma l’avanzamento: per questo un fianco del tornado è più violento dell’altro. Vicino al suolo l’attrito rallenta l’aria, con una legge di potenza a esponente 1⁄7: a 60 metri il vento è circa 1,3 volte quello a 10. La pressione segue il vento in quota.</p>
<h3>2. La pressione che tira verso il centro</h3>
<div class="formula">dp⁄dr = ρ V² ⁄ r &nbsp;&nbsp;→&nbsp;&nbsp; Δp(R) = −ρ V<sub>m</sub>² (π⁄2 − arctan R²)</div>
<p>L’aria gira in tondo solo se la pressione al centro è più bassa. È l’equilibrio ciclostrofico. Nel 2003, vicino a Manchester nel South Dakota, una sonda a terra ha registrato un calo di circa 100 hPa.</p>
<h3>3. Perché si vede l’imbuto</h3>
<div class="formula">H = 125 (T − T<sub>d</sub>) &nbsp;&nbsp;&nbsp; nube dove ρ g y + |Δp| ≥ ρ g H</div>
<p>Dove la pressione cala, l’aria si espande, si raffredda e il vapore diventa goccioline. L’imbuto è la nube che scende verso il centro del vortice. <i>H</i> è la quota della base della nube, in metri, secondo la regola di Espy. Con aria secca l’imbuto resta sospeso, ma il vento al suolo c’è già.</p>
<label>Vento massimo <input id="c-V" type="range" min="25" max="110" value="70" aria-label="Vento massimo"></label><label>Raggio <input id="c-R" type="range" min="20" max="500" value="90" aria-label="Raggio del vento massimo"></label><label>Temperatura <input id="c-T" type="range" min="14" max="38" value="27" aria-label="Temperatura"></label><label>Punto di rugiada <input id="c-Td" type="range" min="4" max="27" value="21" aria-label="Punto di rugiada"></label>
<canvas id="c-profilo" width="1200" height="520" aria-label="Sagoma dell’imbuto e profilo del vento"></canvas><p id="c-esito" role="status"></p>
<h3>4. Aria che entra e aria che sale</h3>
<div class="formula">u<sub>r</sub> = −(1⁄r) ∂ψ⁄∂y &nbsp;&nbsp;&nbsp; w = (1⁄r) ∂ψ⁄∂r &nbsp;&nbsp;&nbsp; S = V<sub>m</sub> ⁄ 2W</div>
<p>Le due velocità vengono da una sola funzione di corrente ψ. Così l’aria che entra dal basso è sempre uguale a quella che sale. Il rapporto di swirl <i>S</i> confronta la rotazione con la salita. Quando cresce, al centro l’aria comincia a scendere, e poi il vortice si divide in vortici minori che gli girano attorno. In questo gioco succede sopra circa 0,6 e 1: sono tarature nostre. Nella realtà le soglie dipendono anche dalla forma della corrente.</p>
<h3>5. I danni e la scala EF</h3>
<table><tr><th>EF0</th><td>da 105 km/h</td></tr><tr><th>EF1</th><td>da 138 km/h</td></tr><tr><th>EF2</th><td>da 179 km/h</td></tr><tr><th>EF3</th><td>da 219 km/h</td></tr><tr><th>EF4</th><td>da 267 km/h</td></tr><tr><th>EF5</th><td>oltre 322 km/h</td></tr></table>
<div class="formula">½ ρ V² C A &gt; tenuta &nbsp;&nbsp;&nbsp; K = ρ V² A ⁄ 2 m g</div>
<p>Ogni fattoria è fatta di centinaia di pezzi: tegole, lastre, assi, lamiere. Un pezzo si stacca quando la spinta del vento supera la sua tenuta, diversa da casa a casa. Quando si apre un varco, il vento entra e spinge anche da dentro. Il numero di Tachikawa <i>K</i> dice se un pezzo vola o cade: una lamiera leggera e larga va lontano, un mattone no.</p>
<p>Una scala EF vera si assegna dopo, guardando i danni. Qui invece il vento è noto, e la sigla dice solo in quale fascia cade.</p>
<h3>6. La terra sollevata</h3>
<div class="formula">Q ∝ V³ (1 − V<sub>s</sub>² ⁄ V²)</div>
<p>Sotto una certa velocità i granelli stanno fermi. Sopra, la quantità cresce con il cubo del vento, come nella legge di Bagnold per la sabbia. La terra sale lungo il bordo, dove l’aria va verso l’alto.</p>
<h3>7. La luce</h3>
<p>Il cielo viene dalla diffusione di Rayleigh e di Mie, come in Burrasca. Nube, imbuto, polvere e pioggia sono un solo volume attraversato dalla luce. Un tornado con il sole alle tue spalle è bianco, lo stesso in controluce è nero.</p>
<h3>Dove il modello semplifica</h3>
<ul><li>Il campo di vento è una formula, non una simulazione completa dell’aria. Il temporale attorno ha una forma disegnata, che il vortice trascina.</li><li>Le tenute degli edifici sono ispirate alle velocità attese della scala EF, con valori scelti da noi per gioco. Non servono a progettare o valutare edifici veri.</li><li>I pezzi in volo non si urtano tra loro.</li><li>Dentro l’occhio il vuoto è sgombro solo quando l’aria scende al centro.</li></ul>
<h3>Con un tornado vero</h3>
<p>Vai subito al riparo: un locale interrato o una stanza interna al piano più basso, lontano dalle finestre. Non inseguirlo e non cercare di superarlo in auto. Segui la protezione civile.</p>
<h3>Fonti</h3>
<ul><li><a href="https://www.weather.gov/oun/efscale" target="_blank" rel="noopener">National Weather Service, scala Fujita migliorata</a></li><li>Vatistas, Kozel e Mih, 1991, un modello più semplice per i vortici concentrati</li><li><a href="https://journals.ametsoc.org/view/journals/atsc/36/9/1520-0469_1979_036_1755_cotlva_2_0_co_2.pdf" target="_blank" rel="noopener">Church e altri, 1979, vortici in laboratorio e rapporto di swirl</a></li><li><a href="https://www.sciencedirect.com/science/article/pii/S016761050500111X" target="_blank" rel="noopener">Holmes e altri, volo dei pannelli nel vento</a></li><li>Tachikawa, 1983; Bagnold, 1941; Hillaire, 2020, atmosfera in tempo reale</li></ul>
<h3>Crediti</h3><p>Codice, modelli 3D, suoni e grafica originali di Sala Zero, generati per via procedurale. I salvataggi restano sul dispositivo. Luoghi, fattorie e uscite sono inventati.</p>`;
