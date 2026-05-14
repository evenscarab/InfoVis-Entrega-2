// --- SISTEMA DE AUDIO (Nivel 1 al 5) ---
const audiosAplausos = {
  1: new Audio('aplausos_nivel1.mp3'),
  2: new Audio('aplausos_nivel2.mp3'),
  3: new Audio('aplausos_nivel3.mp3'),
  4: new Audio('aplausos_nivel4.mp3'),
  5: new Audio('aplausos_nivel5.mp3')
};
let audioActual = null;
let audioTimeout = null;

const CATS = [
  { key: "Sci-Fi / Mecha Puro",          color: "#3B76B0", label: "Sci-Fi / Mecha" },
  { key: "Híbrido (Acción + Sci-Fi)",    color: "#8E5B9E", label: "Fantasía / Acción + Sci-Fi / Mecha" },
  { key: "Fantasía / Acción / Aventura", color: "#C94B6D", label: "Fantasía / Acción " },
  { key: "Otros Géneros",                color: "#9B9389", label: "Otros Géneros" }
];

const keys = CATS.map(c => c.key);
const colorMap = Object.fromEntries(CATS.map(c => [c.key, c.color]));
const labelMap = Object.fromEntries(CATS.map(c => [c.key, c.label]));

const ANNOTATIONS = [
  { year: 2005, title: "Crisis del Mecha y Sci-Fi", text: "El alto costo de la animación mecánica y la crisis demográfica en Japón obligaron a los estudios a buscar géneros más rentables." },
  { year: 2012, title: "El giro al Isekai", text: "Con el éxito de Sword Art Online, la fantasía se volvió el motor financiero de la industria, desplazando a la ciencia ficción." }
];

const IN_BAND = [
  { key: "Híbrido (Acción + Sci-Fi)", year: 2002, title: "<br><br>Cúspide técnica", text: "Fin del auge Sci-Fi de los 90.<br>Ej: <b>GitS: SAC</b> y <b>Planetes</b>." },
  { key: "Otros Géneros", year: 2008, title: "Slice-of-life y romance", text: "Las historias cotidianas ganan terreno ante la fatiga tecnológica." },
  { key: "Fantasía / Acción / Aventura", year: 2022, title: "Hegemonía del Streaming", text: "Ufotable y MAPPA consolidan la fantasía como el género líder global." }
];

async function draw() {
  let rawData;
  try {
    rawData = await d3.csv('anime_exclusivo.csv');
  } catch (e) {
    document.getElementById('chart-container').innerHTML = `<p style="padding:20px;color:#C94B6D;">Error: archivo CSV no encontrado.</p>`;
    return;
  }

  const data = rawData.filter(d => +d.rank_in_year <= 50);
  const YEARS = d3.range(2000, 2026);

  const yearData = YEARS.map(yr => {
    const items = data.filter(d => +d.year === yr);
    const total = items.length || 1;
    const obj = { year: yr };
    keys.forEach(k => {
      obj[k] = (items.filter(d => d.macro_categoria === k).length / total) * 100;
    });
    return obj;
  });

  const container = d3.select('#chart-container');
  container.select('svg').remove(); 
  d3.selectAll('.tooltip').remove();
  
  const tooltip = d3.select("body").append("div").attr("class", "tooltip").style("opacity", 0);

  const W = container.node().clientWidth;
  const ANNO_H = 140; 
  const LABEL_W = 160; 
  const margin = { top: ANNO_H, right: LABEL_W, bottom: 38, left: 54 };
  const H = 500;
  const iW = W - margin.left - margin.right;
  const iH = H - margin.top - margin.bottom;

  const svg = container.insert('svg', '#panel-ranking').attr('width', W).attr('height', H);
  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x = d3.scaleLinear().domain([2000, 2025]).range([0, iW]);
  const y = d3.scaleLinear().domain([0, 100]).range([iH, 0]);

  const radioBolitas = 6.5; 

  const stack = d3.stack().keys(keys)(yearData);

  const area = d3.area()
    .x(d => x(d.data.year))
    .y0(d => y(d[0]))
    .y1(d => y(d[1]))
    .curve(d3.curveCatmullRom.alpha(0.5));

  // 1. DIBUJAMOS LAS CAPAS
  g.selectAll('.layer')
    .data(stack)
    .join('path')
    .attr('class', 'layer')
    .attr('d', area)
    .attr('fill', d => colorMap[d.key])
    .attr('fill-opacity', 0.82)
    .attr('stroke', '#f7f0e2')
    .attr('stroke-width', 1.8)
    .style('cursor', 'pointer')
    .on('click', function(event, d) {
        activarVisibilidad(d.key);
    });

  // Ejes y Textos base
  g.append('g').attr('class', 'y-axis')
    .call(d3.axisLeft(y).ticks(5).tickFormat(d => d + '%').tickSize(-iW))
    .call(g2 => g2.select('.domain').remove())
    .call(g2 => g2.selectAll('.tick line').attr('stroke', 'rgba(0,0,0,0.07)').attr('stroke-dasharray', '3,4'))
    .call(g2 => g2.selectAll('.tick text').style('font-family', 'Outfit').style('font-size', '11px').style('fill', '#a09080').attr('x', -10));

  svg.append('text').attr('class', 'y-title').attr('transform', 'rotate(-90)').attr('x', -(margin.top + iH / 2)).attr('y', 18).attr('text-anchor', 'middle')
    .style('font-size', '10px').style('font-weight', '500').style('fill', '#b0a090').text('% del Top 50 anual');

  g.append('g').attr('transform', `translate(0,${iH})`).attr('class', 'x-axis')
    .call(d3.axisBottom(x).tickValues([2000, 2005, 2010, 2015, 2020, 2025]).tickFormat(d3.format('d')).tickSize(5))
    .call(g2 => g2.select('.domain').remove())
    .call(g2 => g2.selectAll('.tick line').attr('stroke', 'rgba(0,0,0,0.12)'))
    .call(g2 => g2.selectAll('.tick text').style('font-family', 'Outfit').style('font-size', '11px').style('fill', '#a09080').attr('y', 14));

  const etiquetasG = g.append('g').attr('class', 'etiquetas-laterales');
  stack.forEach(series => {
    const d = series[YEARS.length - 1]; 
    if (y(d[0]) - y(d[1]) < 6) return; 
    const ly = (y(d[0]) + y(d[1])) / 2;
    etiquetasG.append('line').attr('x1', iW).attr('x2', iW + 8).attr('y1', ly).attr('y2', ly).attr('stroke', colorMap[series.key]).attr('stroke-width', 1.5).attr('opacity', 0.6);
    etiquetasG.append('text').attr('x', iW + 12).attr('y', ly).attr('dominant-baseline', 'middle').style('font-size', '12.5px').style('font-weight', '600').style('fill', colorMap[series.key]).text(labelMap[series.key]);
  });

  ANNOTATIONS.forEach(anno => {
    const ax = x(anno.year);
    g.append('line').attr('class', 'anno-guias').attr('x1', ax).attr('x2', ax).attr('y1', -ANNO_H + 16).attr('y2', iH).attr('stroke', '#3a3028').attr('stroke-dasharray', '4,4').attr('opacity', 0.35);
    g.append('circle').attr('class', 'anno-guias').attr('cx', ax).attr('cy', iH).attr('r', 3).attr('fill', '#3a3028').attr('opacity', 0.4);
    const isRightOpen = (ax + 240) < iW;
    container.append('div').attr('class', 'anno-box').style('left', isRightOpen ? `${margin.left + ax + 10}px` : 'auto').style('right', isRightOpen ? 'auto' : `${W - margin.left - ax + 10}px`).style('top', '15px').html(`<strong>${anno.title}</strong><p>${anno.text}</p>`);
  });

  IN_BAND.forEach(note => {
    const series = stack.find(s => s.key === note.key);
    const di = YEARS.indexOf(note.year);
    if (!series || di < 0) return;
    const d = series[di];
    if (y(d[0]) - y(d[1]) < 26) return; 
    const nx = x(note.year);
    const ny = (y(d[0]) + y(d[1])) / 2;
    container.append('div').attr('class', 'in-band-anno').style('left', `${margin.left + nx}px`).style('top', `${margin.top + ny}px`).html(`<span class="title">${note.title}</span><span class="text">${note.text}</span>`);
  });


  /**
   * --- 2. PRE-GENERACIÓN DE LAS BOLITAS ---
   */
  function getCentroFranja(year, genero) {
    const indexAnio = YEARS.indexOf(+year);
    if (indexAnio === -1) return iH / 2; 
    const serieSeleccionada = stack.find(s => s.key === genero);
    if (!serieSeleccionada) return iH / 2; 
    const dStack = serieSeleccionada[indexAnio]; 
    return (y(dStack[0]) + y(dStack[1])) / 2;    
  }

  const nodosG = g.append('g').attr('class', 'contenedor-nodos');

  const nodes = nodosG.selectAll('.nodo-anime')
    .data(data) 
    .join('circle')
    .attr('class', 'nodo-anime')
    .attr('r', radioBolitas) 
    .attr('fill', d => colorMap[d.macro_categoria])
    .attr('stroke', '#fff')
    .attr('stroke-width', 0)
    .style('opacity', 0) 
    .style('pointer-events', 'none')
    .attr('cx', d => x(+d.year)) 
    .attr('cy', iH / 2);

  nodes.on('mouseover', function(event, d) {
      d3.select(this).attr('stroke-width', 2.5);
      tooltip.transition().duration(150).style("opacity", 1);
      const nombre = d.title || d.name || 'Desconocido'; 
      tooltip.html(`<strong>${nombre}</strong>Año: ${d.year} | Ranking: ${d.rank_in_year}/50`)
             .style("left", (event.pageX + 12) + "px")
             .style("top", (event.pageY - 28) + "px");
  })
  .on('mousemove', function(event) {
      tooltip.style("left", (event.pageX + 12) + "px").style("top", (event.pageY - 28) + "px");
  })
  .on('mouseout', function() {
      d3.select(this).attr('stroke-width', 0);
      tooltip.transition().duration(300).style("opacity", 0);
  })
  .on('click', function(event, d) {
      const nombre = d.title || d.name || 'Desconocido';
      const ranking = +d.rank_in_year;
      
      d3.select('#panel-titulo').text(nombre);

      d3.select('#panel-año').html(`Top 50 Anime del año <strong style="color: #6b6358; font-size: 13px;">${d.year}</strong>`);
      d3.select('#panel-rango-texto').text(`${ranking}/50`);

      const porcentaje = ((50 - ranking) / 49) * 100;
      d3.select('#termometro-marker').style('left', `${porcentaje}%`);

      d3.select('#panel-ranking').style('display', 'flex').transition().duration(300).style('opacity', 1);

      // SISTEMA DE AUDIO
      const nivel = Math.ceil((51 - ranking) / 10);
      
      clearTimeout(audioTimeout);
      if (audioActual) {
          audioActual.pause();
          audioActual.currentTime = 0;
      }
      
      audioActual = audiosAplausos[nivel];
      if (audioActual) {
          audioActual.play().catch(e => console.log("Audio bloqueado por navegador", e));
          audioTimeout = setTimeout(() => {
              if (audioActual) {
                  audioActual.pause();
                  audioActual.currentTime = 0;
              }
          }, 3000);
      }
  });

  // Lógica para cerrar el panel con la "X"
  d3.select('#cerrar-panel').on('click', function() {
      d3.select('#panel-ranking').transition().duration(300).style('opacity', 0).on('end', function() {
          d3.select(this).style('display', 'none');
      });
  });

  /**
   * --- 3. MOTOR DE FÍSICAS ---
   */
  const simulation = d3.forceSimulation(data)
    .force('x', d3.forceX(d => x(+d.year)).strength(0.8)) 
    .force('y', d3.forceY(d => getCentroFranja(d.year, d.macro_categoria)).strength(0.8)) 
    .force('collide', d3.forceCollide(radioBolitas + 1)) 
    .alphaDecay(0.01) 
    .on('tick', () => {
       const t = Date.now() / 2500; 
       nodes.attr('cx', d => {
           d.vx += Math.cos(t + d.year) * 0.015;
           return d.x = Math.max(radioBolitas + 2, Math.min(iW - radioBolitas - 2, d.x));
       })
       .attr('cy', d => {
           d.vy += Math.sin(t + +d.rank_in_year) * 0.015;
           return d.y = Math.max(radioBolitas + 2, Math.min(iH - radioBolitas - 2, d.y));
       });
    });


  /**
   * --- 4. LÓGICA DE CLIC EN LA CAPA (ACTIVAR VISIBILIDAD) ---
   */
  function activarVisibilidad(generoSeleccionado) {
    d3.selectAll('.layer').transition().duration(600)
      .style('opacity', d => d.key === generoSeleccionado ? 0.45 : 0.82) 
      .style('pointer-events', 'none'); 
      
    d3.selectAll('.anno-box, .in-band-anno, .anno-guias').transition().duration(400).style('opacity', 0);
    d3.select('#btn-volver').style('display', 'block').style('opacity', 0).transition().duration(500).style('opacity', 1);

    nodes.transition().duration(800)
      .style('opacity', d => {
          if (d.macro_categoria !== generoSeleccionado) return 0;
          return (+d.year % 2 === 0) ? 1 : 0.55; 
      })
      .style('pointer-events', d => d.macro_categoria === generoSeleccionado ? 'all' : 'none');

    simulation.alphaTarget(0.015).restart();
  }

  // --- LÓGICA DEL BOTÓN DE VOLVER ---
  d3.select('#btn-volver').on('click', function() {
      clearTimeout(audioTimeout);
      if (audioActual) {
          audioActual.pause();
          audioActual.currentTime = 0;
      }

      nodes.transition().duration(500)
          .style('opacity', 0)
          .style('pointer-events', 'none');

      d3.selectAll('.layer').transition().duration(600).style('opacity', 0.82).style('pointer-events', 'all');
      d3.selectAll('.anno-box, .in-band-anno, .anno-guias').transition().duration(800).style('opacity', 1);

      d3.select('#panel-ranking').transition().duration(300).style('opacity', 0).on('end', function() {
          d3.select(this).style('display', 'none');
      });

      d3.select(this).transition().duration(300).style('opacity', 0).on('end', function() {
          d3.select(this).style('display', 'none');
      });

      simulation.alphaTarget(0);
  });
}

draw();