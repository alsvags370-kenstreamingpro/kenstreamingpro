'use strict';

const agendaClients = () => [...db.clients].sort((a, b) => a.name.localeCompare(b.name, 'es'));

function agendaResults(text) {
 const query = normText(text.trim());
 const digits = query.replace(/\D/g, '');
 const matches = agendaClients().filter(c =>
  normText(c.name).includes(query) || normText(c.contact).includes(query) ||
  (digits && /^[+\d\s().-]+$/.test(query) && /^\+?\d/.test(c.contact || '') && c.contact.replace(/\D/g, '').includes(digits))
 );
 if (!matches.length) return '<p class="empty">' + (query ? 'No se encontraron clientes.' : 'Todavía no hay clientes guardados.') + '</p>';

 const servicesByClient = new Map();
 const now = Date.now();
 for (const membership of db.sales) {
  if (membership.closed || membership.expires <= now) continue;
  const service = account(membership.account)?.service;
  if (!service) continue;
  if (!servicesByClient.has(membership.client)) servicesByClient.set(membership.client, new Map());
  const services = servicesByClient.get(membership.client);
  if (!services.has(service)) services.set(service, membership.id);
 }

 return '<ul class="card agenda-list">' + matches.map(c => {
  const services = [...(servicesByClient.get(c.id) || [])].sort(([a], [b]) => a.localeCompare(b, 'es'))
   .map(([service, membershipId]) => '<button type="button" class="agenda-service-link" data-action="openAgendaMembership" data-id="' + e(membershipId) + '" aria-label="Ver membresía de ' + e(service) + '" title="' + e(service) + '">' + platformIcon(service) + '</button>')
   .join('');
  return '<li class="agenda-row"><div class="agenda-contact"><strong>' + e(privateValue('name', c.name)) + '</strong><small>' +
   e(privateValue('contact', c.contact) || 'Sin contacto') + '</small></div><div class="agenda-tools"><div class="agenda-services">' + services +
   '</div>' + contactButton(c, true) + '</div></li>';
 }).join('') + '</ul>';
}

function agendaPage() {
 return '<section class="agenda-page">' + heading('Agenda', 'Clientes guardados al registrar sus ventas.') +
  '<div class="toolbar">' + input('search', term, 'search', 'id="agendaSearch" placeholder="Buscar por nombre o contacto" aria-label="Buscar en agenda"') +
  '</div><div id="agendaResults">' + agendaResults(term) + '</div></section>';
}

window.pageRenderers.Agenda = agendaPage;
