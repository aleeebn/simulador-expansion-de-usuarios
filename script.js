document.addEventListener('DOMContentLoaded', () => {
    // Llama a la simulación inicial al cargar la página
    runSimulation();
});

// Hacemos que la función runSimulation sea global para que el botón pueda llamarla
window.runSimulation = () => {
    const canvas = document.getElementById('simulationCanvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    // --- Leer Valores de los Inputs ---
    // Usamos parseFloat para leer los números de los campos de texto
    const Dx = parseFloat(document.getElementById('DxInput').value);
    const Dy = parseFloat(document.getElementById('DyInput').value);
    const r_val = parseFloat(document.getElementById('rInput').value);
    const K_val = parseFloat(document.getElementById('KInput').value);

    // --- Definición de Parámetros de Discretización y Estilo ---
    const NUM_X = 20; 
    const NUM_Y = 20; 
    const STEP_X = W / NUM_X;
    const STEP_Y = H / NUM_Y;
    const vectorScale = 15; // Ajustado para ser más sensible a los cambios de r
    const lineColor = '#a83f5d'; 

    // 1. Inicialización de la "población" u(x, y) en t=0 (Pulso Gaussiano)
    const u_initial = (norm_x, norm_y) => {
        const center_x = 0.5;
        const center_y = 0.5;
        const sigma = 0.1;
        // u varía entre 0 y 0.8 (máximo)
        return 0.8 * Math.exp(
            -((norm_x - center_x)**2 + (norm_y - center_y)**2) / (2 * sigma**2)
        );
    };

    // 2. Campo de Crecimiento Logístico (parte no-difusiva de du/dt)
    // f_logistic = r * u * (1 - u / K)
    const f_logistic = (u_val) => {
        // Usamos r_val y K_val leídos de los inputs
        // Verificamos para evitar divisiones por cero o valores no válidos
        if (K_val <= 0 || r_val < 0) return 0;
        return r_val * u_val * (1 - u_val / K_val);
    };

    // --- Función de Dibujo del Campo de Pendientes (Gradiente) ---
    const drawStreamplot = () => {
        ctx.clearRect(0, 0, W, H);

        for (let i = 0; i < NUM_X; i++) {
            for (let j = 0; j < NUM_Y; j++) {
                const x_pixel = (i + 0.5) * STEP_X;
                const y_pixel = (j + 0.5) * STEP_Y;

                const norm_x = x_pixel / W;
                const norm_y = y_pixel / H;
                
                const u_val = u_initial(norm_x, norm_y);

                // --- Aproximación del Gradiente (nabla u) mediante Diferencias Finitas Centrales ---
                
                // Calcular du/dx
                let u_plus_x = u_initial(Math.min(1, norm_x + 1 / NUM_X), norm_y);
                let u_minus_x = u_initial(Math.max(0, norm_x - 1 / NUM_X), norm_y);
                let du_dx = (u_plus_x - u_minus_x) * (NUM_X / 2);

                // Calcular du/dy
                let u_plus_y = u_initial(norm_x, Math.min(1, norm_y + 1 / NUM_Y));
                let u_minus_y = u_initial(norm_x, Math.max(0, norm_y - 1 / NUM_Y));
                let du_dy = (u_plus_y - u_minus_y) * (NUM_Y / 2); 

                // --- Cálculo del Vector Direccional ---
                
                // Magnitud del crecimiento logístico local
                const magnitude_growth = f_logistic(u_val);
                
                // Componentes del vector (Gradiente de u)
                let Vx = du_dx;
                let Vy = du_dy;

                // Magnitud del vector gradiente (dirección)
                let magnitude_grad = Math.sqrt(Vx**2 + Vy**2);

                // Normalizar la dirección y escalar por la tasa de crecimiento logístico (magnitud)
                if (magnitude_grad > 0) {
                    // Direccion normalizada * Tasa de Crecimiento * Escala
                    Vx = (Vx / magnitude_grad) * magnitude_growth * vectorScale;
                    // El eje y del canvas está invertido, ajustamos Vy para coincidir con el sistema cartesiano
                    Vy = -(Vy / magnitude_grad) * magnitude_growth * vectorScale; 
                } else {
                    Vx = 0;
                    Vy = 0;
                }

                // --- Dibujo del Vector con Punta de Flecha ---
                ctx.beginPath();
                ctx.moveTo(x_pixel, y_pixel);
                ctx.lineTo(x_pixel + Vx, y_pixel + Vy);
                ctx.strokeStyle = lineColor;
                ctx.lineWidth = 1.5;
                ctx.stroke();

                // Dibujar la punta de flecha
                const angle = Math.atan2(Vy, Vx);
                const arrowLength = 5;
                
                ctx.lineTo(
                    x_pixel + Vx - arrowLength * Math.cos(angle - Math.PI / 6),
                    y_pixel + Vy - arrowLength * Math.sin(angle - Math.PI / 6)
                );
                ctx.moveTo(x_pixel + Vx, y_pixel + Vy);
                ctx.lineTo(
                    x_pixel + Vx - arrowLength * Math.cos(angle + Math.PI / 6),
                    y_pixel + Vy - arrowLength * Math.sin(angle + Math.PI / 6)
                );
                ctx.stroke();
            }
        }
        
        // Dibuja el contorno inicial y el centro.
        drawInitialDistribution(ctx, W, H, u_initial);
    };

    // Función auxiliar para dibujar el contorno del nicho inicial
    const drawInitialDistribution = (ctx, W, H, u_initial) => {
        const contourLevel = 0.4; 
        
        ctx.beginPath();
        let firstPoint = true;
        
        // Iteramos sobre el lienzo para encontrar el contorno
        for(let i = 0; i < W; i += 2) {
            for(let j = 0; j < H; j += 2) {
                const norm_x = i / W;
                const norm_y = j / H;
                const u_val = u_initial(norm_x, norm_y);

                if (Math.abs(u_val - contourLevel) < 0.01) {
                    if (firstPoint) {
                        ctx.moveTo(i, j);
                        firstPoint = false;
                    } else {
                        ctx.lineTo(i, j);
                    }
                }
            }
        }
        
        ctx.strokeStyle = '#e96784'; 
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#a83f5d'; 
        ctx.beginPath();
        const center_x = W * 0.5;
        const center_y = H * 0.5;
        ctx.arc(center_x, center_y, 5, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.font = '12px Arial';
        ctx.fillText("Nicho Inicial (u máx)", center_x + 10, center_y + 5);
    }

    // Ejecutar el dibujo con los nuevos parámetros
    drawStreamplot();
};