<script>
	import { FileImage, Send, X } from "@lucide/svelte";
	import { onMount } from "svelte";
	import {
		visualAssesor,
		designAssesor,
		projectCoordinator,
	} from "./lib/Tools";

	// 1. VARIABLES REACTIVAS
	let messageContent = "";
	let isMessageEmpty = true;
	let chatHistory = [];
	let isThinking = false;

	// Referencias a elementos del dom
	let hiddenFileInput;
	let base64String;

	// 2. DECLARACIÓN REACTIVA
	// Esta línea se ejecuta AUTOMÁTICAMENTE CADA VEZ que messageContent cambia.
	// El .trim() elimina espacios en blanco al inicio/final.
	$: isMessageEmpty = messageContent.trim().length === 0;

	// 3. Logica del manejo de archivos
	onMount(() => {
		// Lógica del botón de imagen y file input (sin cambios)
		const imageButton = document.getElementById("imageButton");
		if (imageButton && hiddenFileInput) {
			imageButton.addEventListener("click", () => {
				hiddenFileInput.click();
			});
		}

		if (hiddenFileInput) {
			hiddenFileInput.addEventListener("change", (e) => {
				const selectedFile = e.target.files[0];
				if (selectedFile) {
					const reader = new FileReader();
					reader.onloadend = () => {
						const dataURL = reader.result;
						base64String = dataURL.split(",")[1];
					};
					reader.readAsDataURL(selectedFile);
				} else {
					console.log("No file selected");
				}
			});
		}
	});

	// 4. Actualiza el mensaje en el historial
	function updateMessage(
		index,
		content,
		loading = false,
		name = "ASSISTANT"
	) {
		// Si la función se llama con un índice que no existe, sal
		if (index >= chatHistory.length) return;

		chatHistory[index].content = content;
		chatHistory[index].loading = loading;
		chatHistory[index].name = name; // Asegurar que el nombre del agente es correcto

		// Fuerza la reactividad
		chatHistory = chatHistory;
	}

	// 5. Funcion de envio
	async function handleSendMessage() {
		if (isMessageEmpty && !base64String) {
			return;
		}

		isThinking = true;
		const userMessage = messageContent;

		chatHistory = [
			...chatHistory,
			{
				role: "user",
				content: userMessage,
				image: base64String,
			},
		];

		// Añadir el placeholder del asesor
		const visualAssesorIndex = chatHistory.length;
		chatHistory = [
			...chatHistory,
			{
				role: "assistant",
				content: "Analizando requerimientos",
				loading: true,
				name: "Visual Assesor",
			},
		];

		// 6. Llamada a los asesores
		try {
			const visualAssesorReturn = await visualAssesor(
				userMessage,
				base64String
			);

			updateMessage(
				visualAssesorIndex,
				`# 🖼️ Análisis del Visual Assesor\n\n${visualAssesorReturn}`,
				false,
				"Visual Assessor"
			);

			// --- Flujo del Asesor de Diseño ---

			// 3. Placeholder del Asesor de Diseño
			const designAssessorIndex = chatHistory.length;
			chatHistory = [
				...chatHistory,
				{
					role: "assistant",
					content:
						"Refinando el análisis para crear un plan de diseño...",
					loading: true,
					name: "Design Assesor",
				},
			];

			const designAssessorReturn =
				await designAssesor(visualAssesorReturn);

			// 4. Actualizar Globo del Asesor de Diseño
			updateMessage(
				designAssessorIndex,
				`# 📐 Plan de Diseño Detallado\n\n${designAssessorReturn}`,
				false, // Desactivar carga
				"Design Assesor"
			);

			// --- Flujo del Project Coordinator ---
			const projectCoordinatorIndex = chatHistory.length;
			chatHistory = [
				...chatHistory,
				{
					role: "assistant",
					content: "Generando los resultados finales...",
					loading: true,
					name: "Project Coordinator",
				},
			];

			const projectCoordinatorReturn = await projectCoordinator(
				visualAssesorReturn,
				designAssessorReturn
			);

			// 5. Actualizar Globo del Project Coordinator
			updateMessage(
				projectCoordinatorIndex,
				`# 💻 Resultados del Coordinador de Proyecto\n\n${projectCoordinatorReturn}`,
				false, // Desactivar carga
				"Project Coordinator"
			);
		} catch (error) {
			updateMessage(
				chatHistory.length - 1,
				`Error: No se pudo completar la asesoría: ${error.message}`,
				false
			);
		} finally {
			isThinking = false;
			// Limpieza de input mientras se procesa
			messageContent = "";
			base64String = null;
		}
	}
</script>

<div
	class="max-w-3xl mx-auto h-97-fix flex flex-col justify-end p-4 bg-gray-900"
>
	<div
		class="flex-grow bg-gray-800 rounded-lg mb-4 overflow-y-auto p-4 flex flex-col space-y-3"
	>
		{#each chatHistory as message, index (index)}
			{@const roleClasses =
				message.role === "user"
					? "bg-blue-600 text-white self-end rounded-l-lg"
					: "bg-gray-600 text-gray-100 self-start rounded-r-lg"}

			<div
				class="max-w-[75%] p-3 m-4 rounded-lg shadow-md flex flex-col {roleClasses}"
				class:animate-pulse={isThinking}
			>
				{#if message.image && message.role === "user"}
					<img
						src={`data:image/png;base64,${message.image}`}
						alt="Uploaded content"
						class="max-w-full h-auto rounded-lg mb-2"
						style="max-height: 200px; object-fit: cover;"
					/>
				{/if}

				<p class="whitespace-pre-wrap">{message.content}</p>

				{#if message.loading && message.role === "assistant"}
					<span class="text-xs mt-1 italic opacity-75"
						>Generando respuesta de {message.name}...</span
					>
				{/if}
			</div>
		{/each}

		{#if chatHistory.length === 0}
			<p class="text-gray-400 p-4 self-center text-center">
				¡Hola! Sube una imagen y dime qué deseas lograr.
			</p>
		{/if}
	</div>

	<div
		class="flex items-center bg-gray-700 p-2 gap-2 rounded-xl shadow-xl w-full"
	>
		{#if base64String}
			<div class="grid gap-4">
				<div class="preview absolute">
					<button
						on:click={() => (base64String = null)}
						class="text-white font-bold flex items-center justify-center w-2 h-2 p-2 transition duration-150 ease-in-out transform hover:scale-105"
						aria-label="Remove image"
					>
						<X class="w-6 h-6" />
					</button>
					<img
						src={`data:image/png;base64,${base64String}`}
						alt="Preview"
						class="rounded"
					/>
				</div>
			</div>
		{/if}

		<button
			id="imageButton"
			disabled={isThinking}
			class="text-white font-bold rounded-xl flex items-center justify-center w-10 h-10 p-2 transition duration-150 ease-in-out transform hover:scale-105"
			class:bg-blue-600={!base64String}
			class:hover:bg-blue-700={!base64String}
			class:bg-gray-500={!!base64String}
			aria-label="Adjuntar imagen"
		>
			<FileImage class="w-6 h-6" />
		</button>

		<input
			bind:this={hiddenFileInput}
			type="file"
			style="display: none;"
			accept="image/*"
		/>

		<textarea
			bind:value={messageContent}
			id="message"
			rows="1"
			disabled={isThinking}
			class="flex-grow p-2.5 text-sm text-gray-200 bg-gray-800 rounded-lg border-none focus:ring-blue-500 focus:border-blue-500 placeholder-gray-400 resize-none overflow-hidden"
			placeholder="Your message..."
			style="min-height: 40px; max-height: 120px;"
		></textarea>

		<button
			on:click={handleSendMessage}
			disabled={(isMessageEmpty && !base64String) || isThinking}
			class="text-white font-bold rounded-xl flex items-center justify-center w-10 h-10 p-2 transition duration-150 ease-in-out transform hover:scale-105"
			aria-label="Enviar mensaje"
			id="sendMessage"
			class:bg-blue-600={!isMessageEmpty || !!base64String}
			class:hover:bg-blue-700={!isMessageEmpty || !!base64String}
			class:bg-gray-500={isMessageEmpty && !base64String}
			class:cursor-not-allowed={(isMessageEmpty && !base64String) ||
				isThinking}
		>
			<Send class="w-5 h-5" />
		</button>
	</div>
</div>

<style>
	:root {
		--spacing: 0.25rem; /* Example: define your base spacing unit */
		--blue-600: oklch(62.3% 0.214 259.815);
		--gray-600: oklch(55.1% 0.027 264.364);
		--white: #fff;
		--gray-100: oklch(96.7% 0.003 264.542);
		--radius-lg: 0.5rem;
	}

	.h-97-fix {
		height: 97vh;
	}

	textarea {
		box-sizing: border-box;
		height: auto;
	}

	textarea:focus {
		outline: none;
	}
	.max-w-\[75\%\] {
		max-width: 75%;
	}

	.preview {
		bottom: 3.8rem;
	}
	.preview img {
		width: 75px;
	}
	.preview button {
		background-color: rgba(0, 0, 0, 0.3);
		position: relative;
		left: 0.8rem;
		top: 2.8rem;
	}

	.bg-blue-600 {
		background-color: var(--blue-600);
	}

	.bg-gray-600 {
		background-color: var(--gray-600);
	}

	.text-white {
		color: var(--white);
	}

	.text-gray-100 {
		color: var(--gray-100);
	}

	.rounded-l-lg {
		border-top-left-radius: var(--radius-lg);
		border-bottom-left-radius: var(--radius-lg);
	}

	.rounded-r-lg {
		border-top-right-radius: var(--radius-lg);
		border-bottom-right-radius: var(--radius-lg);
	}

	.p-3 {
		padding: calc(var(--spacing) * 3);
	}

	.m-4 {
		margin: calc(var(--spacing) * 4);
	}
</style>
