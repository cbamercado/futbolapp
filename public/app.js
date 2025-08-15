document.addEventListener('DOMContentLoaded', () => {
  const joinBtn = document.getElementById('joinBtn');
  const leaveBtn = document.getElementById('leaveBtn');
  const playerNameInput = document.getElementById('playerName');
  const statusMessage = document.getElementById('status-message');
  const convocatoriaDate = document.getElementById('convocatoria-date');
  const lugaresRestantes = document.getElementById('lugares-restantes');
  const titularesList = document.getElementById('titulares-list');
  const suplentesList = document.getElementById('suplentes-list');
  const titularesCount = document.getElementById('titulares-count');
  const suplentesCount = document.getElementById('suplentes-count');

  const MAX_PLAYERS = 16;

  async function fetchStatus() {
    try {
      const response = await fetch('/api/status');
      const data = await response.json();
      updateUI(data);
    } catch (error) {
      console.error('Error al obtener el estado:', error);
      statusMessage.textContent = 'Error al conectar con el servidor.';
      statusMessage.className = 'status-message closed';
    }
  }

  function updateUI(data) {
    // Mensaje de estado
    statusMessage.textContent = `La convocatoria está ${data.status === 'open' ? 'abierta' : 'cerrada'}.`;
    statusMessage.className = `status-message ${data.status}`;

    // Fecha del partido
    if (data.date) {
        const date = new Date(data.date);
        convocatoriaDate.textContent = `Partido del Lunes, ${date.toLocaleDateString('es-AR')}`;
    } else {
        convocatoriaDate.textContent = '';
    }

    // Botones de acción
    if (data.status === 'open') {
        joinBtn.style.display = 'inline-block';
        if (playerNameInput.value && data.players.some(p => p.name === playerNameInput.value)) {
            leaveBtn.style.display = 'inline-block';
            joinBtn.style.display = 'none';
        }
    } else {
        joinBtn.style.display = 'none';
        leaveBtn.style.display = 'none';
    }

    // Contar lugares
    const titulares = data.players.filter(p => p.status === 'titular');
    const suplentes = data.players.filter(p => p.status === 'suplente');
    
    lugaresRestantes.textContent = `Lugares disponibles: ${Math.max(0, MAX_PLAYERS - titulares.length)}/${MAX_PLAYERS}`;

    // Actualizar listas
    titularesList.innerHTML = titulares.map(p => `<li>${p.name}</li>`).join('');
    suplentesList.innerHTML = suplentes.map((p, index) => `<li>${p.name} (Suplente #${index + 1})</li>`).join('');

    titularesCount.textContent = titulares.length;
    suplentesCount.textContent = suplentes.length;
  }

  joinBtn.addEventListener('click', async () => {
    const playerName = playerNameInput.value;
    if (!playerName) {
      alert('Por favor, ingresa tu nombre.');
      return;
    }
    try {
      const response = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: playerName })
      });
      const message = await response.text();
      alert(message);
      fetchStatus();
    } catch (error) {
      console.error('Error al unirse:', error);
      alert('Error al unirse al partido.');
    }
  });

  leaveBtn.addEventListener('click', async () => {
    const playerName = playerNameInput.value;
    if (!playerName) return;
    try {
      const response = await fetch('/api/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: playerName })
      });
      const message = await response.text();
      alert(message);
      fetchStatus();
    } catch (error) {
      console.error('Error al darse de baja:', error);
      alert('Error al darse de baja.');
    }
  });
  
  // Refresca el estado cada 5 segundos
  setInterval(fetchStatus, 5000);
  fetchStatus();
});
