import {planets} from './physics.mjs?v=0.1.0-2';
const astro='https://mkenne15.github.io/BHCAT/index.html';
export const holes=[
 ['sgra','Sagittarius A*',17.761122,-29.00781,26673,4.3e6,'https://iopscience.iop.org/article/10.3847/2041-8213/ac6674',true],
 ['m87bh','M87*',12.51373,12.3911,55000000,6.5e9,'https://iopscience.iop.org/article/10.3847/2041-8213/ab0ec7',true],
 ['ton618','TON 618',12.47360166,31.47711916,10.8e9,66e9,'https://iopscience.iop.org/article/10.1086/423607',true],
 ['gaiabh1','Gaia BH1',17.47808054,-.58109202,1560,9.62,astro,false],
 ['gaiabh2','Gaia BH2',13.83798108,-59.239005,3800,8.94,astro,false],
 ['gaiabh3','Gaia BH3',19.65519002,14.93091909,1926,32.7,'https://www.esa.int/Science_Exploration/Space_Science/Gaia/Gaia_spots_heaviest_stellar_black_hole_in_our_galaxy',false],
 ['cygx1','Cygnus X-1',19.97268770,35.20160681,7241,21.2,'https://arxiv.org/abs/2102.09091',true],
 ['v404','V404 Cygni',20.40106242,33.86721143,7795,9,'https://www.sc.eso.org/~jcorral/BlackCAT/info.php?id=15',true],
 ['lmcx1','LMC X-1',5.66078567,-69.74320322,156881,10.91,'https://doi.org/10.1088/0004-637X/697/1/573',true],
 ['m33x7','M33 X-7',1.55947778,30.53655556,2739710,15.65,'https://www.nature.com/articles/nature06218',true],
 ['ngc1600bh','NGC 1600*',4.52773833,-5.08610278,208739840,17e9,'https://arxiv.org/abs/1604.01400',false],
 ['vfts243','VFTS 243',5.63566867,-69.15527,163000,10.1,'https://www.nature.com/articles/s41550-022-01730-y',false],
 ['grs1915','GRS 1915+105',19.25320993,10.945807,28049,12.4,'https://arxiv.org/abs/1409.2453',true]
];
export const SCHWARZSCHILD_KM_PER_SOLAR_MASS=2.95325;
export const TON_DISTANCE_NOTE="Quasar a z ≈ 2,22: il punto nel catalogo usa circa 10,8 miliardi di anni di viaggio della luce come distanza convenzionale, non la separazione attuale. Massa storica di circa 66 miliardi di M☉, incerta.";
export const comparisons=[
 ['moon','Luna',3474.8,'#a4a8ba','Diametro medio','https://science.nasa.gov/moon/facts/'],
 ...planets.map(([id,name,r,_el,_rate,_map,color])=>[id,name,r*2,'#'+color.toString(16).padStart(6,'0'),'Diametro medio','https://ssd.jpl.nasa.gov/planets/phys_par.html']),
 ['sun','Sole',1391400,'#ffd966','Diametro nominale','https://science.nasa.gov/sun/facts/'],
 ['betelgeuse','Betelgeuse',2*764*695700,'#fb875b','Stima fotosferica: 764 raggi solari','https://arxiv.org/abs/2006.09837'],
 ['psrj0740','PSR J0740+6620',25.84,'#9bdefb','Stella di neutroni · diametro equatoriale stimato','https://arxiv.org/abs/2406.14467'],
 ...holes.map(([id,n,_a,_d,_l,m,source])=>[id,n,2*SCHWARZSCHILD_KM_PER_SOLAR_MASS*m,'#ca8255','Diametro dell’orizzonte di Schwarzschild',source])
];
export const neutronStars=[
 ['psrj0740','PSR J0740+6620',7.679389,66.342667,3718,12.92,'https://arxiv.org/abs/2406.14467'],
 ['psrj0030','PSR J0030+0451',0.50761763,4.86103178,1060,12.68,'https://iopscience.iop.org/article/10.3847/1538-4357/ae733e/meta']
];
comparisons.push(['psrj0030','PSR J0030+0451',25.36,'#a4d5ef','Stella di neutroni · diametro equatoriale stimato',neutronStars[1][6]]);
