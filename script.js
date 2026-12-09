
// ======================================
// CONEXÃO COM SUPABASE
// ======================================

const SUPABASE_URL = "https://dfveexkfbiuvvimxkszk.supabase.co";

const SUPABASE_KEY = "sb_publishable_1VpOqJXqsvrwBqgv6rH8aA_qJ2mY35r";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ======================================
// ELEMENTOS DO AGENDAMENTO
// ======================================

const bookingForm = document.getElementById("bookingForm");
const dateInput = document.getElementById("data");
const barberInput = document.getElementById("barbeiro");
const timeInput = document.getElementById("horario");
const bookingMessage = document.getElementById("bookingMessage");

// Impedir datas anteriores a hoje
const hoje = new Date();
const dataLocal = [
  hoje.getFullYear(),
  String(hoje.getMonth() + 1).padStart(2, "0"),
  String(hoje.getDate()).padStart(2, "0")
].join("-");

dateInput.min = dataLocal;

// ======================================
// GERAR HORÁRIOS DE 15 EM 15 MINUTOS
// ======================================

function gerarHorarios() {
  const horarios = [];

  for (let minutos = 8 * 60; minutos <= 21 * 60; minutos += 15) {
    const horas = String(Math.floor(minutos / 60)).padStart(2, "0");
    const mins = String(minutos % 60).padStart(2, "0");

    horarios.push(`${horas}:${mins}`);
  }

  return horarios;
}

// ======================================
// CONSULTAR HORÁRIOS OCUPADOS
// ======================================

async function carregarHorarios() {
  const barbeiro = barberInput.value;
  const data = dateInput.value;

  timeInput.innerHTML = '<option value="">Carregando horários...</option>';
  timeInput.disabled = true;

  bookingMessage.textContent = "";

  if (!barbeiro || !data) {
    timeInput.innerHTML = '<option value="">Selecione data e barbeiro</option>';
    return;
  }

  const { data: ocupados, error } = await db.rpc(
    "get_booked_times",
    {
      p_barber: barbeiro,
      p_date: data
    }
  );

  if (error) {
    timeInput.innerHTML = '<option value="">Erro ao consultar horários</option>';
    bookingMessage.textContent = "Não foi possível carregar os horários. Tente novamente.";
    return;
  }

  const horarios = gerarHorarios();

  const ocupadosFormatados = new Set(
    ocupados.map(item => String(item.appointment_time).slice(0, 5))
  );

  timeInput.innerHTML = '<option value="">Escolha um horário</option>';

  horarios.forEach(horario => {
    const option = document.createElement("option");

    option.value = horario;
    option.textContent = ocupadosFormatados.has(horario)
      ? `${horario} — Indisponível`
      : horario;

    if (ocupadosFormatados.has(horario)) {
      option.disabled = true;
    }

    timeInput.appendChild(option);
  });

  timeInput.disabled = false;
}

dateInput.addEventListener("change", carregarHorarios);
barberInput.addEventListener("change", carregarHorarios);

// ======================================
// CONFIRMAR AGENDAMENTO
// ======================================

bookingForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const nome = document.getElementById("nome").value.trim();
  const telefone = document.getElementById("telefone").value.trim();
  const servico = document.getElementById("servico").value;
  const barbeiro = barberInput.value;
  const data = dateInput.value;
  const horario = timeInput.value;

  if (!nome || !telefone || !servico || !barbeiro || !data || !horario) {
    bookingMessage.textContent = "Preencha todos os campos.";
    return;
  }

  if (data < dataLocal) {
    bookingMessage.textContent = "Escolha uma data válida.";
    return;
  }

  const botao = bookingForm.querySelector(".booking-submit");

  botao.disabled = true;
  botao.textContent = "CONFIRMANDO...";
  bookingMessage.textContent = "";

  const { error } = await db.rpc("create_booking", {
    p_customer_name: nome,
    p_phone: telefone,
    p_service: servico,
    p_barber: barbeiro,
    p_date: data,
    p_time: horario
  });

  if (error) {
    bookingMessage.textContent = error.message.includes("já foi reservado")
      ? "Este horário acabou de ser reservado. Escolha outro."
      : "Não foi possível confirmar. Tente novamente.";

    await carregarHorarios();
  } else {
    bookingMessage.textContent =
      "Agendamento confirmado com sucesso! Estamos esperando você.";

    bookingForm.reset();
    dateInput.min = dataLocal;

    timeInput.innerHTML =
      '<option value="">Selecione data e barbeiro</option>';

    timeInput.disabled = true;
  }

  botao.disabled = false;
  botao.textContent = "CONFIRMAR AGENDAMENTO ↗";
});

// ======================================
// ANIMAÇÕES AO ROLAR A PÁGINA
// ======================================

const revealElements = document.querySelectorAll(
  ".section-title, .section-subtitle, .about-content, .about-image, .service-card, .gallery-item, .team-card, .booking-content, .contact-card"
);

revealElements.forEach(element => {
  element.classList.add("reveal");
});

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("active");
      revealObserver.unobserve(entry.target);
    }
  });
}, {
  threshold: 0.12
});

revealElements.forEach(element => {
  revealObserver.observe(element);
});
