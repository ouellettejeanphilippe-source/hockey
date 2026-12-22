# Les vrais chandails qui ratent les règles du dessin lisse

Mesuré le 22 déc. 2026 (4.319.0) par `LISTE=1 node scripts/check_glace_lisse.mjs`. JP tranche entre le vrai chandail et la règle ; d'ici là, la règle proposée est dans la colonne de droite.

| Vérification | Avant (`main`, 4.315.0) | Club sans source | Vrai chandail (4.319.0) |
|---|---|---|---|
| Part de clair au foncé, contre celle du blanc | moins de 1/2, huit vues | **pareil** (au pire 28 %) | **ne s'applique plus** : 35 époques la ratent |
| Bandes visibles, surface | plus de 0,06 | **pareil** (au moins 12,2 %) | plus de 0,06 (au moins 7,8 %) |
| Bandes visibles, nombre de vues | huit | **pareil** | **trois** : 17 tenues la ratent sur huit |
| Bandes visibles, ce qu'on compte | les bandes | **pareil** : `raie2`, `manche2`, `bas2` | **toute couleur autre que celle du chandail** |
| Deux masses de couleur nettes, chandail contre bandes | écart d'au moins 0,2 | **pareil** | **ne s'applique plus** : 112 tenues la ratent |
| Couleurs communes des deux tenues d'un match | rien | rien | **neuf** : moins de 85 % dans la pire vue, et moins d'une affiche sur mille à plus de 70 % |
| Écart entre les deux chandails d'un match | rien | rien | **neuf** : au moins 0,3 |

## 1. Trop de clair au foncé : 35 époques sur 209

La part de clair du chandail foncé, divisée par celle du blanc du même club. La règle demande moins de 50 %. À 100 % et plus, le foncé montre autant de clair que le blanc, ou davantage.

| Club | Saisons | Valeur | Pire vue | Vues ratées sur 8 |
|---|---|---|---|---|
| PIT | 1983-84 | 185,1 % | nord-est | 8 |
| PIT | 1976-77 | 125,5 % | sud-ouest | 8 |
| PHI | 1970-71 à 1977-78 | 124,5 % | sud-ouest | 8 |
| PHI | 1978-79 à 1982-83 | 124,5 % | sud-ouest | 8 |
| PIT | 1975-76 | 123,9 % | sud | 8 |
| WIN | 1979-80 | 121,6 % | sud-ouest | 8 |
| WIN | 1980-81 à 1989-90 | 121,6 % | sud-ouest | 8 |
| PHI | depuis 2023-24 | 111,1 % | sud-ouest | 6 |
| SJS | 1998-99 à 2006-07 | 101,6 % | sud-ouest | 8 |
| CGS | 1970-71 à 1973-74 | 100,0 % | est | 8 |
| LAK | 1980-81 à 1987-88 | 100,0 % | est | 8 |
| PIT | 1970-71 à 1973-74 | 100,0 % | est | 8 |
| TBL | 1992-93 à 2006-07 | 99,1 % | sud-ouest | 8 |
| PIT | 1974-75 | 92,3 % | sud | 8 |
| MNS | 1972-73 à 1974-75 | 91,6 % | sud-ouest | 8 |
| PHI | 1984-85 à 2000-01 | 80,7 % | sud-ouest | 3 |
| PHI | 2001-02 à 2006-07 | 80,7 % | sud-ouest | 3 |
| MNS | 1970-71 à 1971-72 | 80,3 % | sud-ouest | 8 |
| PIT | 2007-08 à 2015-16 | 80,0 % | sud-ouest | 4 |
| PIT | 1977-78 à 1979-80 | 79,2 % | sud-ouest | 6 |
| TBL | 2007-08 à 2010-11 | 72,4 % | sud-ouest | 3 |
| PHI | 1983-84 | 70,1 % | sud | 3 |
| NYR | 1976-77 à 1977-78 | 66,8 % | sud-ouest | 7 |
| WSH | 1974-75 | 60,1 % | sud-ouest | 8 |
| WSH | 1975-76 à 1994-95 | 60,1 % | sud-ouest | 8 |
| CAR | 2017-18 à 2018-19 | 57,2 % | ouest | 3 |
| PIT | 1984-85 à 1986-87 | 56,1 % | sud-ouest | 2 |
| DAL | 1999-00 à 2006-07 | 54,5 % | sud-ouest | 2 |
| FLA | depuis 2016-17 | 54,2 % | nord | 2 |
| PHI | 2010-11 à 2022-23 | 53,5 % | ouest | 1 |
| MIN | depuis 2017-18 | 53,0 % | nord | 1 |
| TBL | depuis 2011-12 | 52,0 % | ouest | 1 |
| PIT | 1980-81 à 1982-83 | 51,1 % | ouest | 1 |
| PIT | 1987-88 à 1991-92 | 51,1 % | ouest | 1 |
| MNS | 1978-79 à 1980-81 | 50,6 % | sud | 1 |

## 2. Bandes invisibles dans au moins une vue : 17 tenues sur 418

La part de la tenue qui n'est pas de la couleur du chandail, dans la pire vue. La règle demande plus de 6 % dans les huit vues.

| Club | Saisons | Tenue | Valeur | Pire vue | Vues ratées sur 8 |
|---|---|---|---|---|---|
| ATL | depuis 2007-08 | foncé | 0,5 % | sud | 2 |
| CBJ | depuis 2007-08 | foncé | 0,7 % | sud | 2 |
| QUE | 1979-80 à 1988-89 | foncé | 1,3 % | sud | 2 |
| ATL | 2006-07 | foncé | 1,6 % | sud | 1 |
| CBJ | 2000-01 à 2006-07 | foncé | 1,6 % | sud | 1 |
| MIN | 2000-01 à 2006-07 | foncé | 1,6 % | sud | 1 |
| PHX | 2007-08 | foncé | 5,8 % | nord-est | 1 |
| PHX | 2008-09 à 2013-14 | foncé | 5,8 % | nord-est | 1 |
| PHX | 2014-15 | foncé | 5,8 % | nord-est | 1 |
| TOR | 2007-08 à 2009-10 | foncé | 5,8 % | nord-est | 1 |
| COL | 2007-08 à 2016-17 | blanc | 0,5 % | sud | 2 |
| NSH | 2007-08 à 2010-11 | blanc | 0,5 % | sud | 2 |
| QUE | 1979-80 à 1988-89 | blanc | 1,3 % | sud | 2 |
| DAL | 1993-94 à 1996-97 | blanc | 1,6 % | sud | 1 |
| DAL | 1997-98 à 1998-99 | blanc | 1,6 % | sud | 1 |
| PHX | 2008-09 à 2013-14 | blanc | 5,8 % | nord-est | 1 |
| TOR | 2007-08 à 2009-10 | blanc | 5,8 % | nord-est | 1 |

## 3. La bande du milieu de la manche a la couleur du chandail : 112 tenues sur 418

L'écart de couleur entre le chandail et cette bande, de 0 (pareil) à 100 (noir contre blanc). La règle demande au moins 20. Toutes valent 0, sauf Hartford en foncé depuis 1992-93, à 18,6. Le vrai chandail a alors une manche unie, ou ses bandes ailleurs.

**En foncé, 55 :**

- ANA : 1993-94 à 2005-06
- ATL : 1999-00 à 2005-06 ; 2006-07 ; depuis 2007-08
- BOS : 1995-96 à 2006-07
- BUF : 1970-71 à 1976-77 ; 1977-78 ; 1978-79 à 1995-96 ; 2017-18 à 2018-19 ; 2019-20 à 2020-21 ; 2021-22 ; depuis 2022-23
- CAR : 2013-14 à 2016-17 ; 2022-23 à 2024-25 ; depuis 2025-26
- CBJ : 2000-01 à 2006-07 ; depuis 2007-08
- CGY : 1995-96 à 1999-00
- COL : 2007-08 à 2016-17 ; 2017-18 à 2020-21 ; depuis 2021-22
- HFD : depuis 1992-93
- MIN : 2000-01 à 2006-07
- MNS : 1975-76 à 1976-77 ; 1977-78
- NSH : 1998-99 à 2006-07 ; 2007-08 à 2010-11 ; 2011-12 à 2016-17
- NYI : 2007-08 à 2009-10
- NYR : 1976-77 à 1977-78
- OTT : 1992-93 à 1994-95 ; depuis 2021-22
- PHI : 1983-84 ; 1984-85 à 2000-01
- PHX : 2003-04 à 2006-07 ; 2007-08 ; 2008-09 à 2013-14 ; 2014-15
- PIT : 1980-81 à 1982-83 ; 1983-84 ; 1987-88 à 1991-92 ; depuis 2016-17
- QUE : 1979-80 à 1988-89 ; depuis 1989-90
- STL : 2014-15 à 2024-25
- TOR : 1970-71 à 1991-92 ; 1992-93 à 2006-07 ; 2007-08 à 2009-10 ; 2010-11 à 2015-16 ; depuis 2016-17
- VAN : 1997-98 à 2002-03 ; 2003-04 à 2006-07
- WSH : 1974-75 ; 1975-76 à 1994-95 ; depuis 2007-08

**En blanc, 57 :**

- ANA : 1993-94 à 2005-06 ; 2006-07 ; 2014-15 à 2023-24 ; depuis 2024-25
- ATL : 1999-00 à 2005-06 ; 2006-07 ; depuis 2007-08
- BOS : 1976-77 ; 1995-96 à 2006-07
- BUF : 1996-97 à 2005-06 ; 2006-07 à 2009-10
- CBJ : 2000-01 à 2006-07 ; depuis 2007-08
- CGY : 1995-96 à 1999-00 ; 2007-08 à 2012-13 ; 2013-14 à 2020-21
- COL : 2007-08 à 2016-17 ; 2017-18 à 2020-21 ; depuis 2021-22
- DAL : 1993-94 à 1996-97 ; 1997-98 à 1998-99 ; depuis 2013-14
- DET : depuis 1970-71
- MIN : 2000-01 à 2006-07 ; 2007-08 à 2012-13 ; 2013-14 à 2016-17 ; depuis 2017-18
- MNS : 1975-76 à 1976-77 ; 1977-78 ; 1978-79 à 1980-81 ; depuis 1991-92
- MTL : 1970-71 à 1976-77 ; depuis 1977-78
- NJD : 1982-83 à 1991-92
- NSH : 2007-08 à 2010-11
- NYR : 1976-77 à 1977-78
- PHI : 2007-08 à 2009-10
- PHX : 2003-04 à 2006-07 ; 2007-08 ; 2008-09 à 2013-14 ; 2014-15 ; 2015-16 à 2020-21
- PIT : 1977-78 à 1979-80 ; 1983-84 ; 1984-85 à 1986-87 ; depuis 2016-17
- QUE : 1979-80 à 1988-89 ; depuis 1989-90
- STL : 2014-15 à 2024-25
- TOR : 1970-71 à 1991-92 ; 1992-93 à 2006-07 ; 2007-08 à 2009-10 ; 2010-11 à 2015-16 ; depuis 2016-17
- WSH : 1974-75 ; 1975-76 à 1994-95 ; depuis 2007-08

## 4. Les affiches à plus de 70 % de couleurs communes : 11 sur 60 656

Le premier club est en blanc, chez lui. La mesure compte comme pareilles deux couleurs voisines (le rouge et l'orange, le marine et le noir) : elle est plus sévère que l'œil. Les trois pires paires de clubs, en image : `docs/captures/glace-lisse/chandails-pires.png`.

| Affiche | Saison | Valeur | Pire vue |
|---|---|---|---|
| WIN contre PHI | 1980-81 | 82,2 % | ouest |
| WIN contre PHI | 1981-82 | 82,2 % | ouest |
| WIN contre PHI | 1982-83 | 82,2 % | ouest |
| WIN contre PHI | 1979-80 | 80,3 % | sud-est |
| CAR contre WSH | 2025-26 | 73,9 % | sud-est |
| OTT contre PHX | 2015-16 | 71,7 % | sud-ouest |
| OTT contre PHX | 2016-17 | 71,7 % | sud-ouest |
| OTT contre PHX | 2017-18 | 71,7 % | sud-ouest |
| OTT contre PHX | 2018-19 | 71,7 % | sud-ouest |
| OTT contre PHX | 2019-20 | 71,7 % | sud-ouest |
| OTT contre PHX | 2020-21 | 71,7 % | sud-ouest |
