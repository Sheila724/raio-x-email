/* Raio-X de um e-mail — cabeçalhos de exemplo (fictícios: domínios example.* e IPs de documentação) */
/* ---------- exemplos fictícios ---------- */
const EX = {
golpe: `Return-Path: <bounce-77812@mailer.example.org>
Delivered-To: cliente@example.net
Received: from mx1.example.net (mx1.example.net [198.51.100.10])
	by caixa.example.net with LMTP id Zk81; Wed, 25 Nov 2026 22:14:09 -0300
Authentication-Results: mx1.example.net;
	spf=pass (example.org: 203.0.113.45 is authorized) smtp.mailfrom=mailer.example.org;
	dkim=none;
	dmarc=fail (p=reject) header.from=example.com
Received: from smtp.mailer.example.org (unknown [203.0.113.45])
	by mx1.example.net (Postfix) with SMTP id 4F1A2; Wed, 25 Nov 2026 22:14:07 -0300
Received: from desktop-7h2k ([203.0.113.45])
	by smtp.mailer.example.org with SMTP; Wed, 25 Nov 2026 22:14:03 -0300
From: "Banco Exemplo" <seguranca@example.com>
Reply-To: <atendimento.banco@example.org>
To: cliente@example.net
Subject: Sua conta foi bloqueada - regularize em 24h
Date: Wed, 25 Nov 2026 22:14:02 -0300
Message-ID: <a81c77@mailer.example.org>
X-Mailer: PHPMailer 6.8
MIME-Version: 1.0`,
atraso: `Return-Path: <nfe@example.org>
Delivered-To: financeiro@example.net
Received: from mx1.example.net (mx1.example.net [198.51.100.10])
	by caixa.example.net with LMTP id 7HcQ; Wed, 25 Nov 2026 09:48:42 -0300
Authentication-Results: mx1.example.net;
	spf=pass smtp.mailfrom=example.org;
	dkim=pass header.d=example.org header.s=mail;
	dmarc=pass header.from=example.org
Received: from filtro.example.net (filtro.example.net [198.51.100.20])
	by mx1.example.net (Postfix) with ESMTPS id 2B7C1
	(version=TLSv1.3 cipher=TLS_AES_128_GCM_SHA256); Wed, 25 Nov 2026 09:48:40 -0300
Received: from smtp.example.org (smtp.example.org [192.0.2.80])
	by filtro.example.net with ESMTPS id 1Ka9
	(version=TLSv1.2 cipher=ECDHE-RSA-AES256-GCM-SHA384); Wed, 25 Nov 2026 09:01:12 -0300
Received: from erp.example.org (erp.example.org [10.20.0.5])
	by smtp.example.org with ESMTPSA id 88Q2; Wed, 25 Nov 2026 09:01:10 -0300
DKIM-Signature: v=1; a=rsa-sha256; d=example.org; s=mail; h=from:to:subject:date; bh=...; b=...
From: "Contabilidade Exemplo" <nfe@example.org>
To: financeiro@example.net
Subject: =?UTF-8?B?Tm90YSBmaXNjYWwgZGUgbm92ZW1icm8=?=
Date: Wed, 25 Nov 2026 09:01:09 -0300
Message-ID: <nfe-20261125-0901@example.org>`,
ok: `Return-Path: <pedidos@example.com>
Delivered-To: cliente@example.net
Received: from mx2.example.net (mx2.example.net [198.51.100.11])
	by caixa.example.net with LMTP id q7Ld; Wed, 25 Nov 2026 14:02:13 -0300
Authentication-Results: mx2.example.net;
	spf=pass (example.com: 192.0.2.25 is authorized) smtp.mailfrom=example.com;
	dkim=pass header.d=example.com header.s=s2026;
	dmarc=pass (p=quarantine) header.from=example.com
Received: from smtp-out.example.com (smtp-out.example.com [192.0.2.25])
	by mx2.example.net (Postfix) with ESMTPS id 8C11F
	(version=TLSv1.3 cipher=TLS_AES_256_GCM_SHA384)
	for <cliente@example.net>; Wed, 25 Nov 2026 14:02:12 -0300
Received: from app01.internal.example.com (app01.internal.example.com [10.0.4.17])
	by smtp-out.example.com with ESMTPSA id 51D0; Wed, 25 Nov 2026 14:02:11 -0300
DKIM-Signature: v=1; a=rsa-sha256; d=example.com; s=s2026; h=from:to:subject:date; bh=...; b=...
From: "Loja Exemplo" <pedidos@example.com>
To: <cliente@example.net>
Subject: Seu pedido #48213 foi enviado
Date: Wed, 25 Nov 2026 14:02:10 -0300
Message-ID: <48213.1764090130@example.com>
MIME-Version: 1.0`
};
