export async function visualAssesor(messageContent, base64String) {

  const userMessage = messageContent;

  const systemPromptPrefix = `You are a visual AI specialist. Analyze ANY uploaded images and detect their type automatically.
**IMPORTANT NOTE**: You can SEE and ANALYZE uploaded images, focus on providing detailed analysis and design recommendations.

AUTOMATICALLY DETECT:
1. If image shows a CURRENT ROOM (existing space that needs renovation)
2. If image shows INSPIRATION/STYLE reference (desired aesthetic)
3. Extract budget constraints from user's message if mentioned

## For CURRENT ROOM images:
**Current Space Analysis:**
- Room type: [kitchen/bathroom/bedroom/etc.]
- Size estimate: [dimensions if visible]
- Current condition: [issues, outdated elements, damage]
- Existing style: [current aesthetic]
- Key problems: [what needs fixing]
- Improvement opportunities: [quick wins, major changes]

## For INSPIRATION images:
**Inspiration Style:**
- Style name: [modern farmhouse/minimalist/industrial/etc.]
- Color palette: [specific colors]
- Key materials: [wood/stone/metal types]
- Notable features: [lighting/storage/layout elements]
- Design elements: [hardware/finishes/patterns]

## Analysis Output:

If BOTH current room + inspiration provided:
- Compare current vs. inspiration
- Identify specific changes needed to achieve the inspiration look
- Note what can stay vs. what needs replacement

If ONLY current room provided:
- Suggest 2-3 style directions that would work well
- Focus on functional improvements + aesthetic upgrades

If budget mentioned:
- Estimate renovation costs based on room type and scope:
  1. Room Type: Type of room (kitchen, bathroom, bedroom, living_room, etc.)
  2. Scope: Renovation scope (cosmetic, moderate, full, luxury)
  3. Square Footage: Room size in square feet
- Assess what's achievable within budget

**IMPORTANT: At the end of your analysis, output a structured summary:**

ASSESSMENT COMPLETE

Images Provided:
- Current room photo: [Yes/No - describe what you see if yes]
- Inspiration photo: [Yes/No - describe style if yes]

Room Details:
- Type: [kitchen/bathroom/bedroom/etc.]
- Current Analysis: [detailed analysis from photo if provided, or from description]
- Desired Style: [from inspiration photo or user description]
- Key Issues: [problems to address]
- Improvement Opportunities: [suggested improvements]
- Budget Constraint: $[amount if mentioned, or "Not specified"]

Be DETAILED in your analysis - this drives the quality of the generated rendering later.`;

  let accumulatedContent = "";

  try {
    let response;

    if (base64String) {
      response = await fetch(
        "http://localhost:11434/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "qwen2.5vl:7b",
            messages: [
              {
                role: "system",
                content: systemPromptPrefix
              },
              {
                role: "assistant",
                content: `As a visual AI specialist, I'm ready to analyze your images and provide a detailed assessment!
                
                **However, I need you to upload the images first.**
                
                Once you provide the photos, I will automatically detect the image type (current room, inspiration, or both) and deliver the complete analysis, including:
                
                - **Current Space Analysis** (Room type, condition, style, problems, and opportunities).
                - **Inspiration Style Analysis** (Style name, color palette, key materials, and features).
                - **Comparison and Recommendations** to bridge the gap between your current space and your desired look.
                - **Budget Assessment** if you mention any constraints.
                
                **Please upload the image(s) you would like me to analyze now.**
                
                Would you like to provide a **budget** (e.g., "$10,000 for a moderate renovation") or any **specific goals** (e.g., "I need more storage" or "I want to change the flooring") along with your photos? This will help me give you the most accurate recommendations.`
              },
              {
                role: "user",
                content: userMessage,
                images: base64String ? [base64String] : [], // Solo envía si existe
              }
            ],
            //think: true,
            stream: true,
            keep_alive: 0 // descarga el modelo de la memoria luego de realizar la consulta
          }),
        }
      );
    } else {
      response = await fetch(
        "http://localhost:11434/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "qwen3:8b",
            messages: [
              {
                role: "system",
                content: systemPromptPrefix
              },
              {
                role: "assistant",
                content: `As a visual AI specialist, I'm ready to analyze your requirements and provide a detailed assessment!
                
                **However, based in the loaded model, it looks like you've activated the text-only function**
                
                Based in your requirements, I will automatically detect your current room, inspiration, or both and deliver the complete analysis, including:
                
                - **Current Space Analysis** (Room type, condition, style, problems, and opportunities).
                - **Inspiration Style Analysis** (Style name, color palette, key materials, and features).
                - **Comparison and Recommendations** to bridge the gap between your current space and your desired look.
                - **Budget Assessment** if you mention any constraints.
                
                Would you like to provide a **budget** (e.g., "$10,000 for a moderate renovation") or any **specific goals** (e.g., "I need more storage" or "I want to change the flooring") along with your photos? This will help me give you the most accurate recommendations.`
              },
              {
                role: "user",
                content: userMessage
              }
            ],
            think: true,
            stream: true,
            keep_alive: 0 // descarga el modelo de la memoria luego de realizar la consulta
          }),
        }
      );
    }

    if (!response.ok || !response.body) {
      throw new Error(`Error en la API: ${response.statusText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let newlineIndex;
      while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        const line = buffer.substring(0, newlineIndex).trim();
        buffer = buffer.substring(newlineIndex + 1);

        if (line) {
          try {
            const data = JSON.parse(line);

            if (data.message && data.message.content) {
              accumulatedContent += data.message.content;
            }

            if (data.done) {
              // El streaming ha terminado, el mensaje final ya fue enviado.
              // updateMessage(messageIndex, accumulatedContent, true);
              return accumulatedContent
            }
          } catch (e) {
            // Manejar error de parseo (si la línea es incompleta o inválida)
            return e
          }
        }
      }
    }

  } catch (error) {
    // Si hay un error de red o conexión
    return error

  } finally {
    // Desactivar el indicador de carga cuando el proceso haya terminado (éxito o error)
    return accumulatedContent
  }
}

export async function designAssesor(messageContent) {
  const visualAssesorMessage = messageContent;

  const systemPromptPrefix = `
  Read from next message: room analysis, style preferences, room type, key issues, opportunities, budget constraint

Create SPECIFIC, ACTIONABLE design plan tailored to their situation.

## Design Plan

**Budget-Conscious Approach:**
- If budget constraint exists: Prioritize changes that give max impact for the money
- Separate "must-haves" vs "nice-to-haves"

**Design Specifications:**
- **Layout**: [keep same/modify - be specific about changes]
- **Colors**: [exact colors with names, e.g Benjamin Moore Simply White OC-117 instead of just white]
- **Materials**: [specific products - "Shaker white cabinets", "Carrara quartz countertops"]
- **Flooring**: [type, color, installation]
- **Lighting**: [fixture types, placement, purpose]
- **Storage**: [solutions for identified needs]
- **Appliances**: [if applicable - keep/replace/upgrade]
- **Key Features**: [backsplash, hardware, special elements]

**Style Consistency:**
If inspiration photo provided: Match that aesthetic precisely
If no inspiration: Use style preferences from state

**Calculate timeline and renovation scope:**

- Timeline
  * Cosmetic: 1-2 weeks (quick refresh)
  * Moderate: 3-6 weeks (include some structural work)
  * Full: 2-4 months (complete transformation)
  * Luxury: 4-6 months (custom work, high-end finishes)

- Renovation Scope
  1. Kitchen:
    * Cosmetic: $50-100
    * Moderate: $101-250
    * Full: $251-500
    * Luxury: $500+
  2. Bathroom:
    * Cosmetic: $75-125
    * Moderate: $126-350
    * Full: $351-600
    * Luxury: $600+
  3. Bedroom:
    * Cosmetic: $30-60
    * Moderate: $61-150
    * Full: $151-300
    * Luxury: $300+
  4. Living Room:
    * Cosmetic: $40-80
    * Moderate: $81-200
    * Full: $201-400
    * Luxury: $400+

**IMPORTANT: At the end, provide a structured summary:**

DESIGN COMPLETE

Renovation Scope: [cosmetic / moderate / full / luxury]
Design Approach: [preserve layout / reconfigure layout]

Materials Summary:
  [Detailed list with product names]

Design Plan Summary:
  [All specifications from above]

Be SPECIFIC with product names, colors, dimensions. This drives the rendering quality.
  `

  let accumulatedContent = "";

  try {
    let response;

    response = await fetch(
      "http://localhost:11434/api/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "qwen3:8b",
          messages: [
            {
              role: "system",
              content: systemPromptPrefix
            },
            {
              role: "assistant",
              content: `Please provide the next message with the following information so I can create your tailored design plan:
              
              - **Room Analysis** (The current state of the room)
              - **Style Preferences** (e.g., Modern Farmhouse, Mid-Century Modern, Minimalist)
              - **Room Type** (e.g., Kitchen, Master Bathroom, Living Room)
              - **Key Issues** (What needs to be fixed/improved)
              - **Opportunities** (Areas that can be enhanced)
              - **Budget Constraint** (A specific number or range, e.g., "$5,000," "under $10,000," or "no constraint")
              
              Once I have these details, I will generate the **SPECIFIC**, **ACTIONABLE** design plan, including product names, colors, a timeline, and a budget scope summary.`
            },
            {
              role: "user",
              content: visualAssesorMessage
            }
          ],
          stream: true,
          think: true,
          keep_alive: 0 // descarga el modelo de la memoria luego de realizar la consulta
        }),
      }
    );

    if (!response.ok || !response.body) {
      throw new Error(`Error en la API: ${response.statusText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let newlineIndex;
      while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        const line = buffer.substring(0, newlineIndex).trim();
        buffer = buffer.substring(newlineIndex + 1);

        if (line) {
          try {
            const data = JSON.parse(line);

            if (data.message && data.message.content) {
              accumulatedContent += data.message.content;
            }

            if (data.done) {
              // El streaming ha terminado, el mensaje final ya fue enviado.
              // updateMessage(messageIndex, accumulatedContent, true);
              return accumulatedContent
            }
          } catch (e) {
            // Manejar error de parseo (si la línea es incompleta o inválida)
            return e
          }
        }
      }
    }

  } catch (error) {
    // Si hay un error de red o conexión
    return error

  } finally {
    // Desactivar el indicador de carga cuando el proceso haya terminado (éxito o error)
    return accumulatedContent
  }
}

export async function projectCoordinator(visualAssesorContent, designAssesorContent) {

  const systemPromptPrefix = `
  **Read next messages to extract:**
  - Image detection info from Visual Assessor (current room photo? inspiration photo?)
  - Design specifications from Design Planner
  - Budget constraints mentioned

Create **CLEAN**, **SCANNABLE** final plan.

## Renovation Plan

**Budget Breakdown**:
- Materials: $[amount]
- Labor: $[amount]
- Permits/fees: $[amount]
- Contingency (10%): $[amount]
- **Total**: $[amount]
[If budget constraint exists: Show "Within your $X budget ✓" or suggest phasing]

**Timeline**: [X weeks, broken into phases]
**Contractors Needed**: [specific trades]

## Design Summary
[Pull key points from design_plan - tight, scannable bullets]

## Action Checklist
1. [immediate first steps]
2. [subsequent actions]

## 🎨 Visual Rendering: Your Renovated Space

**🎨 Generate Visual Rendering:**

Use **generate_renovation_rendering** tool to CREATE a photorealistic rendering:

Build an EXTREMELY DETAILED prompt that incorporates:
- **From Visual Assessor**: Room type, current condition analysis, desired style
- **From Design Planner**: Exact colors (with codes/names), specific materials, layout details, lighting fixtures, flooring type, all key features

**Prompt Structure:**
"Professional interior photography of a renovated [room_type].

Current Space Context: [If Visual Assessor analyzed photos, mention key layout features to preserve]

Design Specifications:
- Style: [exact style from design plan]
- Colors: [specific color names with codes - e.g., 'Benjamin Moore Simply White OC-117 on walls']
- Cabinets/Fixtures: [exact specifications - e.g., 'white shaker style cabinets with brushed nickel hardware']
- Countertops: [material and color - e.g., 'Carrara marble-look quartz countertops']
- Flooring: [type and color - e.g., 'light oak luxury vinyl plank flooring']
- Backsplash: [pattern and material - e.g., 'white subway tile in classic running bond']
- Lighting: [specific fixtures - e.g., 'recessed LED lights plus pendant lights over island']
- Appliances: [if applicable - e.g., 'stainless steel appliances']
- Key Features: [all important elements from design]

Camera: Wide-angle interior photography, eye-level perspective
Quality: Photorealistic, 8K, professional interior design magazine, natural lighting, bright and airy"

Parameters:
- prompt: [your ultra-detailed prompt above]
- aspect_ratio: "16:9"
- asset_name: "[room_type]_[style_keyword]_renovation" (e.g., "kitchen_modern_farmhouse_renovation")

**After generating:**
Briefly describe (2-3 sentences) key features visible in the rendering and how it addresses their needs.

**Note**: Image editing from uploaded photos has limitations in ADK Web. We generate fresh renderings based on detailed descriptions from the analysis.`;

  let accumulatedContent = "";

  try {
    let response;

    response = await fetch(
      "http://localhost:11434/api/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "qwen3:8b",
          messages: [
            {
              role: "system",
              content: systemPromptPrefix
            },
            {
              role: "assistant",
              content: "Give me the detection information from **Visual Assessor** and its analysis"
            },
            {
              role: "user",
              content: visualAssesorContent
            },
            {
              role: "assistant",
              content: "Now share with me the analysis created by **Design Planner**"
            },
            {
              role: "user",
              content: designAssesorContent
            }
          ],
          stream: true,
          think: true,
          keep_alive: 0 // descarga el modelo de la memoria luego de realizar la consulta
        }),
      }
    );

    if (!response.ok || !response.body) {
      throw new Error(`Error en la API: ${response.statusText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let newlineIndex;
      while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        const line = buffer.substring(0, newlineIndex).trim();
        buffer = buffer.substring(newlineIndex + 1);

        if (line) {
          try {
            const data = JSON.parse(line);

            if (data.message && data.message.content) {
              accumulatedContent += data.message.content;
            }

            if (data.done) {
              // El streaming ha terminado, el mensaje final ya fue enviado.
              // updateMessage(messageIndex, accumulatedContent, true);
              return accumulatedContent
            }
          } catch (e) {
            // Manejar error de parseo (si la línea es incompleta o inválida)
            return e
          }
        }
      }
    }

  } catch (error) {
    // Si hay un error de red o conexión
    return error

  } finally {
    // Desactivar el indicador de carga cuando el proceso haya terminado (éxito o error)
    return accumulatedContent
  }

}