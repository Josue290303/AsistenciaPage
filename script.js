document.addEventListener("DOMContentLoaded", function(){

// ===============================
// VARIABLES GLOBALES
// ===============================

let registros = JSON.parse(localStorage.getItem("registros")) || [];
let mesActual = "";
let graficoInstance = null;

// ===============================
// CARGA INICIAL
// ===============================

const mesSelector = document.getElementById("mesSelector");
mesSelector.value = new Date().toISOString().slice(0,7);
mesActual = mesSelector.value;

renderizar();

// ===============================
// LOGOUT
// ===============================

window.logout = function(){
    localStorage.removeItem("auth");
    window.location.href="login.html";
}

// ===============================
// CAMBIAR MES
// ===============================

window.cambiarMes = function(){
    mesActual = mesSelector.value;
    renderizar();
}

// ===============================
// REGISTRAR ASISTENCIA
// ===============================

window.registrar = function(){

    let fecha = document.getElementById("fecha").value;

    if(!fecha || !fecha.startsWith(mesActual)){
        alert("Fecha fuera del mes seleccionado");
        return;
    }

    let minutos = 0;

    minutos += calcularTurno("ingresoManana","salidaManana");
    minutos += calcularTurno("ingresoTarde","salidaTarde");

    registros = registros.filter(r => r.fecha !== fecha);
    registros.push({fecha, minutos});

    localStorage.setItem("registros", JSON.stringify(registros));

    renderizar();
}

// ===============================
// CALCULAR TURNO
// ===============================

function calcularTurno(ingresoId, salidaId){

    let ingreso = document.getElementById(ingresoId).value;
    let salida = document.getElementById(salidaId).value;

    if(!ingreso || !salida) return 0;

    let [h1,m1] = ingreso.split(":").map(Number);
    let [h2,m2] = salida.split(":").map(Number);

    return (h2*60+m2)-(h1*60+m1);
}

// ===============================
// FERIADOS PERÚ
// ===============================

function esFeriadoPeru(fecha){

    const feriados = [
        "01-01","04-03","05-01","06-07","06-29",
        "07-23","07-28","07-29","08-06","08-30",
        "10-08","11-01","12-08","12-25"
    ];

    let mes = String(fecha.getMonth()+1).padStart(2,"0");
    let dia = String(fecha.getDate()).padStart(2,"0");

    return feriados.includes(`${mes}-${dia}`);
}

// ===============================
// CALCULAR ESPERADO
// ===============================

function calcularEsperado(){

    let [año,mes] = mesActual.split("-").map(Number);
    let diasMes = new Date(año,mes,0).getDate();

    let total = 0;

    for(let d=1; d<=diasMes; d++){

        let fecha = new Date(año,mes-1,d);
        let dia = fecha.getDay();

        if(dia===0) continue;
        if(esFeriadoPeru(fecha)) continue;

        if(dia>=1 && dia<=5) total += 8*60;
        if(dia===6) total += 4*60;
    }

    return total;
}

// ===============================
// RENDERIZAR
// ===============================

function renderizar(){

    let tabla = document.querySelector("#tabla tbody");
    tabla.innerHTML="";

    let trabajados = 0;

    registros
    .filter(r=>r.fecha.startsWith(mesActual))
    .sort((a,b)=>a.fecha.localeCompare(b.fecha))
    .forEach(r=>{

        trabajados += r.minutos;

        let fila = tabla.insertRow();
        fila.insertCell(0).innerText = r.fecha;
        fila.insertCell(1).innerText = convertir(r.minutos);
    });

    let esperado = calcularEsperado();
    let diferencia = trabajados - esperado;

    let mensaje = 
        `TOTAL TRABAJADO: ${convertir(trabajados)}\n` +
        `TOTAL ESPERADO: ${convertir(esperado)}\n`;

    if(diferencia < 0){
        mensaje += `DEUDA: ${convertir(Math.abs(diferencia))}`;
    } 
    else if(diferencia > 0){
        mensaje += `HORAS A FAVOR: ${convertir(diferencia)}`;
    } 
    else{
        mensaje += "HORAS COMPLETAS ✔";
    }

    document.getElementById("resumen").innerText = mensaje;

    let porcentaje = esperado===0 ? 0 : (trabajados/esperado)*100;
    porcentaje = Math.min(porcentaje,100);

    document.getElementById("progreso").style.width = porcentaje+"%";

    renderGrafico();
}

// ===============================
// CONVERTIR
// ===============================

function convertir(min){
    let h = Math.floor(min/60);
    let m = min%60;
    return `${h}h ${m}m`;
}

// ===============================
// EXPORTAR CSV
// ===============================

window.exportarCSV = function(){

    let trabajados = 0;
    let contenido="Fecha,Horas\n";

    registros
    .filter(r=>r.fecha.startsWith(mesActual))
    .forEach(r=>{
        trabajados += r.minutos;
        contenido += `${r.fecha},${convertir(r.minutos)}\n`;
    });

    let esperado = calcularEsperado();
    let diferencia = trabajados - esperado;

    contenido += "\n";
    contenido += `TOTAL TRABAJADO,${convertir(trabajados)}\n`;
    contenido += `TOTAL ESPERADO,${convertir(esperado)}\n`;

    let blob=new Blob([contenido],{type:"text/csv"});
    let link=document.createElement("a");
    link.href=URL.createObjectURL(blob);
    link.download="reporte_asistencia.csv";
    link.click();
}

// ===============================
// GRÁFICO
// ===============================

function renderGrafico(){

    const canvas = document.getElementById("grafico");
    if(!canvas) return;

    const ctx = canvas.getContext("2d");

    if(graficoInstance){
        graficoInstance.destroy();
    }

    // Obtener días del mes actual
    let [año, mes] = mesActual.split("-").map(Number);
    let diasMes = new Date(año, mes, 0).getDate();

    let etiquetas = [];
    let datos = [];

    for(let d = 1; d <= diasMes; d++){

        let diaFormateado = String(d).padStart(2,"0");
        let fechaCompleta = `${mesActual}-${diaFormateado}`;

        let registro = registros.find(r => r.fecha === fechaCompleta);

        etiquetas.push(d); // Día 1,2,3...

        if(registro){
            datos.push((registro.minutos/60).toFixed(2)); // convertir a horas
        } else {
            datos.push(0);
        }
    }

    graficoInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: etiquetas,
            datasets: [{
                label: 'Horas trabajadas por día',
                data: datos,
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            },
            plugins:{
                legend:{
                    labels:{color:"white"}
                }
            }
        }
    });
}


});
