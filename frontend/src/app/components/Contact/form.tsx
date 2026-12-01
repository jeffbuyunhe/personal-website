'use client'

import emailServices from "@/app/services/email-service";
import { EmailFormInput } from "@/app/services/types";
import { useForm } from "react-hook-form";
import { useEffect, useRef, useState } from "react";

export default function Form() {
    const { register, handleSubmit, reset, formState: { errors } } = useForm<EmailFormInput>();
    const [formStatus, setFormStatus] = useState('');
    const clearStatusTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => {
        if (clearStatusTimeout.current) clearTimeout(clearStatusTimeout.current);
    }, []);

    function scheduleStatusClear() {
        if (clearStatusTimeout.current) clearTimeout(clearStatusTimeout.current);
        clearStatusTimeout.current = setTimeout(() => setFormStatus(''), 5000);
    }

    async function onSubmit(data: EmailFormInput) {
        reset();
        setFormStatus('Sending email...');
        const res = await emailServices.sendEmail(data);
        setFormStatus(res.success ?? res.error ?? 'Unknown error.');
        scheduleStatusClear();
    }

    return <div className="w-full">
        <form className="grid grid-cols-1 md-lg:grid-cols-2 gap-4 text-xl" onSubmit={handleSubmit(onSubmit)} noValidate>
            <input
                type="text"
                placeholder="Name"
                aria-label="Name"
                aria-invalid={!!errors.name}
                className="w-full min-w-0 p-2 border-gray-200 border-2 rounded-md"
                {...register("name", { required: true, maxLength: 200 })} />
            <input
                type="email"
                placeholder="Email"
                aria-label="Email"
                aria-invalid={!!errors.email}
                className="w-full min-w-0 p-2 border-gray-200 border-2 rounded-md"
                {...register("email", { required: true, maxLength: 320, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ })} />
            <textarea
                placeholder="Message"
                rows={6}
                aria-label="Message"
                aria-invalid={!!errors.message}
                className="w-full min-w-0 md-lg:col-span-2 p-2 border-gray-200 border-2 rounded-md"
                {...register("message", { required: true, maxLength: 5000 })} />
            <input type="submit" className="w-fit mb-4 px-6 py-2 rounded-md bg-gray-800 text-white hover:bg-black hover:cursor-pointer" />
        </form>
        <p className="text-xl h-10" role="status" aria-live="polite">{formStatus}</p>
    </div>
}