// app.js - Lógica de interfaz estilo escritorio para Gestión de Inventario

const registros = [
  {
    codigo: 'PRD-001',
    nombre: 'Teclado USB',
    categoria: 'Accesorios',
    precio: 45000,
    cantidad: 15,
    activo: true,
    tipo: 'Físico',
    detalle: 'Teclado estándar en español resistente a salpicaduras.'
  }
];

let codigoSeleccionado = null;
let modoEdicion = false;
let accionPendienteDialogo = null;

// Referencias al DOM
const form = document.querySelector('#producto');
const estado = document.querySelector('#estado');
const cuerpoTabla = document.querySelector('#cuerpo-tabla');
const contadorRegistros = document.querySelector('#contador-registros');
const btnEditar = document.querySelector('#btn-editar');
const btnEliminar = document.querySelector('#btn-eliminar');
const btnSubmit = document.querySelector('#btn-submit');
const btnCancelarEdicion = document.querySelector('#btn-cancelar-edicion');

const dialogoConfirmacion = document.querySelector('#confirmacion');
const dialogoTitulo = document.querySelector('#dialogo-titulo');
const dialogoMensaje = document.querySelector('#dialogo-mensaje');
const dialogoAyuda = document.querySelector('#dialogo-ayuda');

// Función para mostrar mensajes de estado de forma segura (textContent)
function mostrarEstado(mensaje, tipo = 'info') {
  estado.textContent = mensaje;
  estado.className = 'barra-estado';
  if (tipo === 'exito') estado.classList.add('exito');
  if (tipo === 'error') estado.classList.add('error');
}

// Renderizar tabla de registros
function renderizarTabla() {
  cuerpoTabla.innerHTML = '';

  if (registros.length === 0) {
    const filaVacia = document.createElement('tr');
    const celda = document.createElement('td');
    celda.colSpan = 8;
    celda.textContent = 'No hay productos registrados en el inventario.';
    celda.style.textAlign = 'center';
    filaVacia.appendChild(celda);
    cuerpoTabla.appendChild(filaVacia);
  } else {
    registros.forEach((prod) => {
      const tr = document.createElement('tr');
      tr.tabIndex = 0; // Permite selección por teclado
      if (prod.codigo === codigoSeleccionado) {
        tr.classList.add('seleccionada');
      }

      const valores = [
        prod.codigo,
        prod.nombre,
        prod.categoria,
        prod.tipo,
        `$${Number(prod.precio).toLocaleString('es-CO')}`,
        prod.cantidad,
        prod.activo ? 'Activo' : 'Inactivo',
        prod.detalle || '—'
      ];

      valores.forEach((val) => {
        const td = document.createElement('td');
        td.textContent = val;
        tr.appendChild(td);
      });

      const seleccionarFila = () => {
        codigoSeleccionado = prod.codigo;
        actualizarBotonesSeleccion();
        renderizarTabla();
        mostrarEstado(`Producto seleccionado: ${prod.codigo} - ${prod.nombre}`);
      };

      tr.addEventListener('click', seleccionarFila);
      tr.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          seleccionarFila();
        }
      });

      cuerpoTabla.appendChild(tr);
    });
  }

  contadorRegistros.textContent = `${registros.length} producto${registros.length === 1 ? '' : 's'}`;
  actualizarBotonesSeleccion();
}

function actualizarBotonesSeleccion() {
  const haySeleccion = codigoSeleccionado !== null;
  btnEditar.disabled = !haySeleccion;
  btnEliminar.disabled = !haySeleccion;
}

// Abrir diálogo modal de confirmación
function solicitarConfirmacion(titulo, mensaje, callback) {
  dialogoTitulo.textContent = titulo;
  dialogoMensaje.textContent = mensaje;
  accionPendienteDialogo = callback;
  dialogoConfirmacion.returnValue = 'cancelar';
  dialogoConfirmacion.showModal();
}

dialogoConfirmacion.addEventListener('close', () => {
  if (dialogoConfirmacion.returnValue === 'confirmar' && typeof accionPendienteDialogo === 'function') {
    accionPendienteDialogo();
  }
  accionPendienteDialogo = null;
});

// Limpiar formulario y reiniciar estado de edición
function limpiarFormulario() {
  form.reset();
  document.querySelector('#activo').checked = true;
  document.querySelector('#codigo').readOnly = false;
  modoEdicion = false;
  btnSubmit.textContent = 'Guardar producto';
  btnCancelarEdicion.hidden = true;
  document.querySelector('#codigo').focus();
}

// Validación completa del formulario
function validarDatos(datos, esEdicion) {
  const codigo = datos.codigo.trim();
  const nombre = datos.nombre.trim();
  const categoria = datos.categoria;
  const precio = Number(datos.precio);
  const cantidadRaw = datos.cantidad.trim();
  const cantidad = Number(cantidadRaw);
  const tipo = datos.tipo;

  if (!codigo) {
    document.querySelector('#codigo').focus();
    return 'Error: El código del producto es obligatorio.';
  }
  if (!esEdicion && registros.some(r => r.codigo.toLowerCase() === codigo.toLowerCase())) {
    document.querySelector('#codigo').focus();
    return `Error: Ya existe un producto registrado con el código "${codigo}".`;
  }
  if (!nombre) {
    document.querySelector('#nombre').focus();
    return 'Error: El nombre del producto es obligatorio.';
  }
  if (!categoria) {
    document.querySelector('#categoria').focus();
    return 'Error: Debe seleccionar una categoría.';
  }
  if (datos.precio === '' || Number.isNaN(precio) || precio <= 0) {
    document.querySelector('#precio').focus();
    return 'Error: El precio debe ser un valor numérico mayor que cero.';
  }
  if (cantidadRaw === '' || Number.isNaN(cantidad) || cantidad < 0 || !Number.isInteger(cantidad)) {
    document.querySelector('#cantidad').focus();
    return 'Error: La cantidad debe ser un número entero mayor o igual a cero.';
  }
  if (!tipo) {
    document.querySelector('input[name="tipo"]').focus();
    return 'Error: Seleccione el tipo de producto (Físico o Digital).';
  }
  return null;
}

// Evento submit del formulario
form.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const formData = new FormData(form);
  const datos = Object.fromEntries(formData);
  datos.activo = document.querySelector('#activo').checked;

  const error = validarDatos(datos, modoEdicion);
  if (error) {
    mostrarEstado(error, 'error');
    return;
  }

  const productoNormalizado = {
    codigo: datos.codigo.trim(),
    nombre: datos.nombre.trim(),
    categoria: datos.categoria,
    precio: Number(datos.precio),
    cantidad: Number(datos.cantidad),
    activo: datos.activo,
    tipo: datos.tipo,
    detalle: (datos.detalle || '').trim()
  };

  if (modoEdicion) {
    const indice = registros.findIndex(r => r.codigo === codigoSeleccionado);
    if (indice !== -1) {
      registros[indice] = productoNormalizado;
      mostrarEstado(`Producto "${productoNormalizado.nombre}" actualizado correctamente.`, 'exito');
    }
  } else {
    registros.push(productoNormalizado);
    codigoSeleccionado = productoNormalizado.codigo;
    mostrarEstado(`Producto "${productoNormalizado.nombre}" guardado con éxito.`, 'exito');
  }

  limpiarFormulario();
  renderizarTabla();
});

// Cargar producto seleccionado para edición
function iniciarEdicion() {
  if (!codigoSeleccionado) {
    mostrarEstado('Seleccione primero un producto de la tabla para editar.', 'error');
    return;
  }
  const prod = registros.find(r => r.codigo === codigoSeleccionado);
  if (!prod) return;

  document.querySelector('#codigo').value = prod.codigo;
  document.querySelector('#codigo').readOnly = true;
  document.querySelector('#nombre').value = prod.nombre;
  document.querySelector('#categoria').value = prod.categoria;
  document.querySelector('#precio').value = prod.precio;
  document.querySelector('#cantidad').value = prod.cantidad;
  document.querySelector('#activo').checked = prod.activo;
  document.querySelector('#detalle').value = prod.detalle;

  const radioTipo = document.querySelector(`input[name="tipo"][value="${prod.tipo}"]`);
  if (radioTipo) radioTipo.checked = true;

  modoEdicion = true;
  btnSubmit.textContent = 'Actualizar producto';
  btnCancelarEdicion.hidden = false;
  document.querySelector('#nombre').focus();
  mostrarEstado(`Editando producto ${prod.codigo}. Modifique los campos y pulse Actualizar.`);
}

// Eliminar producto seleccionado con confirmación
function iniciarEliminacion() {
  if (!codigoSeleccionado) {
    mostrarEstado('Seleccione primero un producto de la tabla para eliminar.', 'error');
    return;
  }
  const prod = registros.find(r => r.codigo === codigoSeleccionado);
  if (!prod) return;

  solicitarConfirmacion(
    'Eliminar producto',
    `¿Desea eliminar permanentemente "${prod.nombre}" (${prod.codigo})?`,
    () => {
      const idx = registros.findIndex(r => r.codigo === codigoSeleccionado);
      if (idx !== -1) {
        registros.splice(idx, 1);
        if (modoEdicion) limpiarFormulario();
        codigoSeleccionado = null;
        renderizarTabla();
        mostrarEstado(`Producto "${prod.nombre}" eliminado del inventario.`, 'exito');
      }
    }
  );
}

// Acción Nuevo / Limpiar con confirmación si hay datos escritos
function verificarLimpieza(mensajeEstado) {
  const hayDatos =
    document.querySelector('#codigo').value.trim() !== '' ||
    document.querySelector('#nombre').value.trim() !== '' ||
    document.querySelector('#precio').value !== '' ||
    document.querySelector('#cantidad').value !== '' ||
    document.querySelector('#detalle').value.trim() !== '' ||
    modoEdicion;

  if (hayDatos) {
    solicitarConfirmacion(
      'Confirmar acción',
      '¿Desea limpiar el formulario? Se perderán los datos no guardados.',
      () => {
        limpiarFormulario();
        codigoSeleccionado = null;
        renderizarTabla();
        mostrarEstado(mensajeEstado);
      }
    );
  } else {
    limpiarFormulario();
    codigoSeleccionado = null;
    renderizarTabla();
    mostrarEstado(mensajeEstado);
  }
}

btnCancelarEdicion.addEventListener('click', () => {
  solicitarConfirmacion(
    'Cancelar edición',
    '¿Desea descartar los cambios realizados en este producto?',
    () => {
      limpiarFormulario();
      mostrarEstado('Edición cancelada. Los datos originales se conservaron.');
    }
  );
});

// Controlador unificado para Menú y Barra de Herramientas (3.3.4 & 3.3.6)
document.querySelectorAll('[data-accion]').forEach((boton) => {
  boton.addEventListener('click', () => {
    // Cerrar cualquier menú desplegable abierto
    document.querySelectorAll('.menu-principal details[open]').forEach((d) => d.removeAttribute('open'));

    switch (boton.dataset.accion) {
      case 'nuevo':
        verificarLimpieza('Formulario listo para registrar un nuevo producto.');
        break;
      case 'guardar':
        form.requestSubmit();
        break;
      case 'editar':
        iniciarEdicion();
        break;
      case 'eliminar':
        iniciarEliminacion();
        break;
      case 'limpiar':
        verificarLimpieza('Formulario limpiado.');
        break;
      case 'ayuda':
        dialogoAyuda.showModal();
        break;
    }
  });
});

// Cerrar menús al hacer clic fuera
document.addEventListener('click', (e) => {
  if (!e.target.closest('.menu-principal')) {
    document.querySelectorAll('.menu-principal details[open]').forEach((d) => d.removeAttribute('open'));
  }
});

// Inicializar vista
renderizarTabla();
