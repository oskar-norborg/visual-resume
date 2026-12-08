import * as d3 from 'd3';
import resume from './data/resume.json';

d3.select('#name').text(resume.name);
d3.select('#headline').text(resume.headline);

const parse = d3.timeParse('%Y-%m');
const items = resume.experience.map(d => ({
  ...d,
  startDate: parse(d.start),
  endDate: d.end ? parse(d.end) : new Date(),
}));

const width = 1000, rowH = 34, margin = { top: 10, right: 20, bottom: 30, left: 20 };
const height = margin.top + margin.bottom + items.length * rowH;
const color = d3.scaleOrdinal().domain(['work', 'education']).range(['var(--work)', 'var(--education)']);

const x = d3.scaleTime()
  .domain([d3.min(items, d => d.startDate), new Date()])
  .range([margin.left, width - margin.right]);

const svg = d3.select('#timeline').append('svg')
  .attr('viewBox', [0, 0, width, height])
  .attr('width', '100%');

svg.append('g')
  .attr('class', 'axis')
  .attr('transform', `translate(0,${height - margin.bottom})`)
  .call(d3.axisBottom(x).ticks(d3.timeYear.every(1)));

const row = svg.selectAll('g.row').data(items).join('g')
  .attr('class', 'row')
  .attr('transform', (d, i) => `translate(0,${margin.top + i * rowH})`);

row.append('rect')
  .attr('x', d => x(d.startDate))
  .attr('width', d => x(d.endDate) - x(d.startDate))
  .attr('height', rowH - 8)
  .attr('rx', 4)
  .attr('fill', d => color(d.category));

row.append('text')
  .attr('class', 'bar-label')
  .attr('x', d => x(d.startDate) + 8)
  .attr('y', (rowH - 8) / 2)
  .attr('dy', '0.35em')
  .text(d => `${d.title} · ${d.org}`);
