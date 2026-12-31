const SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbyI_ZmPSYRObI9lY_MymXJIKija-_wZKA4isNosYpBlyY8AjDAUC5r1WjagnnCeg1Lw/exec";

const requiredFields = [
  "name",
  "email",
  "subject",
  "countryCode",
  "contact",
  "service",
  "message",
];

export async function POST(request) {
  let submittedForm;

  try {
    submittedForm = await request.formData();
  } catch {
    return Response.json({ error: "Invalid form submission." }, { status: 400 });
  }

  const values = Object.fromEntries(
    requiredFields.map((field) => [field, submittedForm.get(field)])
  );

  if (
    requiredFields.some(
      (field) =>
        typeof values[field] !== "string" || !values[field].trim()
    )
  ) {
    return Response.json(
      { error: "Please complete all required fields." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    return Response.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  if (!/^\+[1-9]\d{0,2}$/.test(values.countryCode)) {
    return Response.json(
      { error: "Please enter a valid country calling code." },
      { status: 400 }
    );
  }

  if (!/^\d{4,12}$/.test(values.contact)) {
    return Response.json(
      { error: "Please enter a valid international phone number." },
      { status: 400 }
    );
  }

  const form = new FormData();
  requiredFields
    .filter((field) => field !== "countryCode")
    .forEach((field) =>
      form.append(
        field,
        field === "contact"
          ? `${values.countryCode}${values.contact}`
          : values[field]
      )
    );

  try {
    const response = await fetch(SCRIPT_URL, {
      method: "POST",
      body: form,
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        "Contact service returned status:",
        response.status,
        response.url
      );

      if (response.status === 403) {
        return Response.json(
          {
            error:
              "Google Apps Script denied access. Check that its web app deployment is active and allows access to anyone.",
          },
          { status: 502 }
        );
      }

      return Response.json(
        { error: "The message could not be sent. Please try again later." },
        { status: 502 }
      );
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error("Contact service request failed:", error);
    return Response.json(
      { error: "The message could not be sent. Please try again later." },
      { status: 502 }
    );
  }
}
