document.addEventListener('DOMContentLoaded', () => {
  // --- DATA SIMULATION ---
  const routes = [
    { id: 101, name: "City Center to Railway Station", from: "Central Market", to: "Railway Station", km: 12.5, min: 45, buses: [1,2,3], status: "delayed", stops: [
      {name:"Central Market",lat:31.9220,lng:75.5505},
      {name:"Main Street Junction",lat:31.9240,lng:75.5480},
      {name:"Hospital Road",lat:31.9280,lng:75.5420},
      {name:"City Park",lat:31.9310,lng:75.5350},
      {name:"University Gate",lat:31.9350,lng:75.5280},
      {name:"Sports Complex",lat:31.9380,lng:75.5200},
      {name:"Railway Station",lat:31.9420,lng:75.5120}
    ]},
    { id: 102, name: "Airport Express", from: "City Center", to: "Airport Terminal", km: 28, min: 60, buses: [4,5], status: "on-time", stops: [
      {name:"City Center",lat:31.9220,lng:75.5505},
      {name:"North Bypass",lat:31.9500,lng:75.5400},
      {name:"Industrial Area",lat:31.9650,lng:75.5350},
      {name:"Airport Road Junction",lat:31.9800,lng:75.5200},
      {name:"Airport Terminal",lat:32.0000,lng:75.5000}
    ]},
    { id: 103, name: "Residential to Market", from:"Residential Complex A",to:"Central Market", km:8.5, min:30, buses:[6,7], status:"delayed", stops:[
      {name:"Residential Complex A",lat:31.8800,lng:75.5800},
      {name:"School Road",lat:31.8900,lng:75.5700},
      {name:"Police Station",lat:31.9000,lng:75.5600},
      {name:"Central Market",lat:31.9220,lng:75.5505}
    ]},
    { id: 104, name: "Shopping Circuit", from:"Central Market",to:"Shopping Mall", km:6.2, min:25, buses:[8,9], status:"delayed", stops:[
      {name:"Central Market",lat:31.9220,lng:75.5505},
      {name:"Shopping Mall",lat:31.9300,lng:75.5400}
    ]}
  ];

  let buses = [
    { id: 1001, route:101, curr:6, status:"on-time", passengers:11, capacity:50 },
    { id: 1002, route:101, curr:1, status:"on-time", passengers:5, capacity:50 },
    { id: 1003, route:101, curr:5, status:"on-time", passengers:10, capacity:50 },
    { id: 2001, route:102, curr:1, status:"on-time", passengers:11, capacity:60 },
    { id: 2002, route:102, curr:2, status:"delayed", passengers:8, capacity:60 },
    { id: 3001, route:103, curr:3, status:"delayed", passengers:13, capacity:45 },
  ];

  // --- DOM & TABS LOGIC ---
  const tabs = {
    "home": document.getElementById('homeTab'),
    "map": document.getElementById('mapTab'),
    "routes": document.getElementById('routesTab'),
    "buses": document.getElementById('busesTab'),
    "guide": document.getElementById('guideTab')
  };

  let selectedRouteId = null;
  let leafletMap = null;
  let stopsLayer = null;
  let busLayerGroup = null;

  // Sidebar Navigation
  document.querySelectorAll("#sidebarNav li").forEach(el=>{
    el.onclick = () => {
      // Hide all tabs
      Object.values(tabs).forEach(t => t.classList.add('hidden'));
      // Remove active state from all nav items
      document.querySelectorAll('#sidebarNav li').forEach(li => li.classList.remove('sidebar-active'));
      
      // Activate clicked tab
      el.classList.add('sidebar-active');
      tabs[el.dataset.tab].classList.remove('hidden');
      
      // --- MAP FIX ---
      if (el.dataset.tab === 'map') {
        renderMapView();
        // Force Leaflet to check container size after it becomes visible
        setTimeout(() => {
          if (leafletMap) leafletMap.invalidateSize();
        }, 100); 
      }
      
      if (el.dataset.tab === 'routes') renderAllRoutes();
      if (el.dataset.tab === 'buses') renderActiveBuses();
      if (el.dataset.tab === 'home') renderFeaturedRoutes();
    };
  });

  // --- RENDER FUNCTIONS ---

  function renderFeaturedRoutes() {
    let html = "";
    routes.forEach(r=>{
      let statusTag = r.status === "delayed"
        ? `<span class="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-sm">Delayed</span>`
        : `<span class="bg-green-100 text-green-700 px-2 py-1 rounded-full text-sm">On Time</span>`;
      html += `<div tabindex="0" class="bg-white shadow rounded p-6 search-result-card mb-3 cursor-pointer transition-all">
        <div class="flex items-center justify-between mb-2">
          <span class="bg-primary text-white px-3 py-1 rounded-full font-bold">${r.id}</span>
          ${statusTag}
        </div>
        <div class="font-bold mb-1 text-xl">${r.name}</div>
        <div class="text-md text-gray-600 mb-2">${r.from} → ${r.to}</div>
        <div class="flex gap-3 text-gray-600 text-md">
          <span class="flex items-center gap-1"><span class="material-icons-outlined text-lg">straighten</span>${r.km} km</span>
          <span class="flex items-center gap-1"><span class="material-icons-outlined text-lg">schedule</span>${r.min} min</span>
          <span class="flex items-center gap-1"><span class="material-icons-outlined text-lg">directions_bus</span>${r.buses.length} buses</span>
        </div>
      </div>`;
    });
    document.getElementById("featuredRoutes").innerHTML = html;
  }

  function renderDashboardStats() {
    document.getElementById("activeBusesStat").innerText = buses.length;
    document.getElementById("activeRoutesStat").innerText = routes.length;
    document.getElementById("avgWaitStat").innerText = Math.round(6 + Math.random()*2); 
    let onTime = buses.filter(b=>b.status==="on-time").length;
    let delayed = buses.filter(b=>b.status==="delayed").length;
    document.getElementById("onTimeCount").innerText = onTime;
    document.getElementById("delayedCount").innerText = delayed;
  }

  function renderAllRoutes() {
    let html = '';
    routes.forEach(route => {
      html += `<div class="bg-white shadow rounded p-4 mb-4 search-result-card cursor-pointer" onclick="window.showRouteDetails(${route.id})">
        <div class="flex items-center justify-between mb-2">
          <span class="bg-primary text-white px-3 py-1 rounded-full font-bold">${route.id}</span>
          <span class="flex items-center gap-1 px-2 py-1 rounded-full text-sm ${route.status === 'delayed' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}">
            ${route.status === "delayed" ? '<span class="material-icons-outlined text-sm">fiber_manual_record</span> Delayed' : '<span class="material-icons-outlined text-sm">fiber_manual_record</span> On Time'}
          </span>
        </div>
        <div class="font-bold text-xl mb-1">${route.name}</div>
        <div class="text-sm text-gray-600 mb-2">${route.from} &rarr; ${route.to}</div>
        <div class="flex gap-6 text-gray-600 text-xs mb-2">
          <span>${route.km} km</span>
          <span>${route.min} min</span>
          <span>${route.buses.length} buses active</span>
          <span>${route.stops.length} stops</span>
        </div>
      </div>`;
      if (selectedRouteId === route.id) {
        html += renderRouteDetailsPanel(route);
      }
    });
    document.getElementById("allRoutesList").innerHTML = html;
  }

  // Make this available globally so HTML onclick attributes can access it
  window.showRouteDetails = function(routeId) {
    selectedRouteId = routeId;
    renderAllRoutes();
  };

  function renderRouteDetailsPanel(route) {
    let activeBuses = buses.filter(bus => bus.route === route.id);
    let startStop = route.stops[0].name;
    let endStop = route.stops[route.stops.length-1].name;
    
    let stopsHTML = route.stops.map((stop,i) => {
      let busesHere = activeBuses.filter(bus=>bus.curr===i);
      let eta = i*3;
      return `<div class="flex items-center gap-4 py-2">
        <div class="flex flex-col items-center">
          <div class="stop-indicator"></div>
          ${i<route.stops.length-1?'<div class="stop-line"></div>':''}
        </div>
        <div class="flex-1 font-semibold text-lg">${stop.name}</div>
        <div class="text-sm text-gray-600">${busesHere.length>0
          ? `<span class="material-icons-outlined text-blue-700 align-middle">directions_bus</span> <span class="font-medium text-blue-700">${busesHere.length} bus(es) here</span>`
          : 'No bus scheduled'}</div>
        <div class="text-sm text-gray-500">${eta} min</div>
      </div>`;
    }).join('');
    
    return `<div class="bg-white border rounded-lg shadow p-6 mb-8">
      <div class="flex flex-wrap justify-between text-primary mb-4 text-lg font-semibold">
        <div>Start Stop<br><span class="font-bold text-2xl text-primary">${startStop}</span></div>
        <div>End Stop<br><span class="font-bold text-2xl text-primary">${endStop}</span></div>
        <div>Total Distance<br><span class="font-bold text-2xl text-primary">${route.km} km</span></div>
        <div>Journey Time<br><span class="font-bold text-2xl text-primary">${route.min} min</span></div>
        <div>Total Stops<br><span class="font-bold text-2xl text-primary">${route.stops.length}</span></div>
        <div>Active Buses<br><span class="font-bold text-2xl text-primary">${activeBuses.length}</span></div>
      </div>
      <h3 class="text-lg font-bold text-primary mb-2">All Stops</h3>
      <div class="border-l-2 border-primary pl-4">
        ${stopsHTML}
      </div>
    </div>`;
  }

  function renderActiveBuses() {
    let html = '';
    buses.forEach(bus => {
      let route = routes.find(r=>r.id===bus.route);
      let stop = route.stops[bus.curr] ? route.stops[bus.curr].name : "-";
      let lastUpdated = "just now"; 
      let percent = Math.round((bus.passengers / bus.capacity)*100);
      let statusBadge = bus.status === "delayed"
        ? `<span class="bg-orange-100 text-orange-700 px-4 py-1 rounded-full text-sm font-semibold flex items-center gap-2 float-right"><span class="material-icons-outlined text-base">fiber_manual_record</span>Delayed</span>`
        : `<span class="bg-green-100 text-green-700 px-4 py-1 rounded-full text-sm font-semibold flex items-center gap-2 float-right"><span class="material-icons-outlined text-base">fiber_manual_record</span>On Time</span>`
      
      html += `<div class="bg-white shadow rounded-lg p-7 mb-3 flex flex-col relative" style="min-width:320px;">
        <div class="flex flex-row items-baseline mb-2">
          <span class="text-xl font-bold mr-2">Bus ${bus.id}</span>
          <div class="ml-auto">${statusBadge}</div>
        </div>
        <div class="mb-4">
          <div class="flex justify-between items-center mb-1">
            <span class="bg-gray-200 px-3 py-1 rounded-full font-semibold text-gray-700 text-sm">Route ${route.id}</span>
          </div>
          <div class="grid grid-cols-2 mt-2 text-base">
            <span class="text-gray-700">Current Stop:</span>
            <span class="font-bold text-right">${stop}</span>
            <span class="text-gray-700">Speed:</span>
            <span class="font-bold text-right">${25 + Math.floor(Math.random()*20)} km/h</span>
            <span class="text-gray-700">Passengers:</span>
            <span class="font-bold text-right">${bus.passengers}/${bus.capacity}</span>
            <span class="text-gray-700">Updated:</span>
            <span class="font-bold text-right">${lastUpdated}</span>
          </div>
        </div>
        <div>Capacity: ${percent}%</div>
        <div class="w-full h-2 rounded bg-gray-200 mt-1">
          <div class="bg-primary h-2 rounded" style="width:${percent}%"></div>
        </div>
      </div>`;
    });
    document.getElementById('activeBusesList').innerHTML = html;
  }

  function renderMapView() {
    if (!leafletMap) {
      document.getElementById('mapview').innerHTML = "";
      leafletMap = L.map('mapview').setView([31.9220, 75.5505], 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© OpenStreetMap'
      }).addTo(leafletMap);
      
      stopsLayer = L.layerGroup().addTo(leafletMap);
      busLayerGroup = L.layerGroup().addTo(leafletMap);
      
      routes.forEach(route=>{
        route.stops.forEach(stp=>{
          L.marker([stp.lat, stp.lng]).addTo(stopsLayer).bindPopup(`${stp.name}`);
        });
      });
    }

    if (busLayerGroup) busLayerGroup.clearLayers();
    buses.forEach(bus=>{
      let route = routes.find(r=>r.id===bus.route);
      let stop = route.stops[bus.curr];
      let busIcon = L.icon({
        iconUrl: "https://cdn-icons-png.flaticon.com/512/61/61262.png",
        iconSize: [30,30]
      });
      let emptySeats = bus.capacity - bus.passengers;
      let emptiness = Math.round(100 - (emptySeats / bus.capacity) * 100);
      let popupHTML = `
        <strong>Bus ${bus.id}</strong><br>
        Route: ${route.id} - ${route.name}<br>
        Status: <span class="${bus.status==='on-time' ? 'text-green-700':'text-yellow-800'} font-semibold">${bus.status}</span><br>
        Passengers: <strong>${bus.passengers}</strong> / ${bus.capacity} <br>
        Emptiness: <strong>${emptySeats}</strong> seats free (${100-emptiness}%)<br>
        Current Stop: ${stop.name}<br>
      `;
      L.marker([stop.lat, stop.lng], {icon:busIcon}).addTo(busLayerGroup).bindPopup(popupHTML);
    });

    document.getElementById('mapRouteMeta').innerHTML =
      `<div class="mt-4 mb-2 font-semibold">Total Active Buses: ${buses.length}, On Time: ${buses.filter(b=>b.status==='on-time').length}, Delayed: ${buses.filter(b=>b.status==='delayed').length}</div>`;
  }

  // Search Function
  function searchFunc(){
    let query = document.getElementById('globalSearch').value.trim().toLowerCase();
    let results = [];
    if (query === "") {document.getElementById('searchResults').innerHTML = "";return;}
    
    let busResults = buses.filter(bus =>
      bus.id.toString().toLowerCase().includes(query) ||
      routes.find(r => r.id === bus.route).name.toLowerCase().includes(query)
    );
    let routeResults = routes.filter(route =>
      route.id.toString().includes(query) || route.name.toLowerCase().includes(query)
    );
    
    results = [
      ...busResults.map(bus => {
        let route = routes.find(r=>r.id===bus.route);
        return `<div tabindex="0" class="bg-white rounded search-result-card p-4 mb-2">
          <div class="font-bold mb-1">Bus ${bus.id}</div>
          <div class="text-xs">Route: <span class="font-semibold">${route.id} - ${route.name}</span></div>
          <div class="flex gap-4 mt-2 text-sm">
            <span>Status: <span class="${bus.status==='on-time'?'text-green-700':'text-yellow-600'}">${bus.status}</span></span>
            <span>Passengers: <span>${bus.passengers}/${bus.capacity}</span></span>
          </div>
          <div class="text-xs mt-2">Current Stop: ${route.stops[bus.curr].name}</div>
        </div>`;
      }),
      ...routeResults.map(route => {
        return `<div tabindex="0" class="bg-white rounded search-result-card p-4 mb-2">
          <div class="font-bold mb-1">${route.name}</div>
        </div>`;
      })
    ];
    
    document.getElementById('searchResults').innerHTML = results.length
      ? results.join("")
      : '<div class="bg-white rounded p-6 text-red-600 search-result-card">No matching buses or routes found!</div>';
  }

  document.getElementById('globalSearch').addEventListener('keydown', function(e){
    if(e.key==="Enter"){searchFunc();}
  });

  // Simulation Loop
  function simulate() {
    buses.forEach(bus=>{
      let route = routes.find(r=>r.id===bus.route);
      bus.curr = (bus.curr+1)%route.stops.length;
      bus.status = Math.random()>0.8?"delayed":"on-time";
      bus.passengers = Math.min(Math.max(bus.passengers+(Math.random()>0.5?1:-1),0),bus.capacity);
    });
    
    renderDashboardStats();
    if (!tabs.home.classList.contains('hidden')) {renderFeaturedRoutes(); renderDashboardStats();}
    if (!tabs.routes.classList.contains('hidden')) renderAllRoutes();
    if (!tabs.buses.classList.contains('hidden')) renderActiveBuses();
    // Only render map if the tab is active
    if (!tabs.map.classList.contains('hidden')) renderMapView();
  }

  // Initialize
  renderDashboardStats();
  renderFeaturedRoutes();
  renderAllRoutes();
  renderActiveBuses();
  setInterval(simulate, 5000);
});