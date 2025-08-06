require('dotenv').config();
const { Client, GatewayIntentBits, Partials, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, Events } = require('discord.js');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const config = require('./config.json');

const db = new sqlite3.Database('./whitelist.db');
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers], partials: [Partials.GuildMember] });

client.once('ready', () => {
  console.log(`Bot online como ${client.user.tag}`);
  db.run(`CREATE TABLE IF NOT EXISTS whitelist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    discord_id TEXT,
    discord_tag TEXT,
    steam_id TEXT,
    character_name TEXT,
    age TEXT,
    date_created TEXT
  )`);
});

client.on(Events.GuildMemberAdd, member => {
  if (config.initialRoleId) {
    member.roles.add(config.initialRoleId).catch(console.error);
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isChatInputCommand() && interaction.commandName === 'whitelist') {
    if (interaction.channel.id !== config.allowedChannelId) return interaction.reply({ content: 'Use este comando no canal correto.', ephemeral: true });

    const modal = new ModalBuilder()
      .setCustomId('whitelistModal')
      .setTitle('Formulário de Whitelist');

    const steamInput = new TextInputBuilder()
      .setCustomId('steam_id')
      .setLabel('Steam ID')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const nameInput = new TextInputBuilder()
      .setCustomId('character_name')
      .setLabel('Nome do personagem')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const ageInput = new TextInputBuilder()
      .setCustomId('age')
      .setLabel('Idade')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const row1 = new ActionRowBuilder().addComponents(steamInput);
    const row2 = new ActionRowBuilder().addComponents(nameInput);
    const row3 = new ActionRowBuilder().addComponents(ageInput);
    modal.addComponents(row1, row2, row3);

    await interaction.showModal(modal);
  }

  if (interaction.isModalSubmit() && interaction.customId === 'whitelistModal') {
    const steam_id = interaction.fields.getTextInputValue('steam_id');
    const character_name = interaction.fields.getTextInputValue('character_name');
    const age = interaction.fields.getTextInputValue('age');
    const discord_id = interaction.user.id;
    const discord_tag = interaction.user.tag;
    const date_created = new Date().toISOString();

    db.run(`INSERT INTO whitelist (discord_id, discord_tag, steam_id, character_name, age, date_created) VALUES (?, ?, ?, ?, ?, ?)`,
      [discord_id, discord_tag, steam_id, character_name, age, date_created],
      function (err) {
        if (err) return interaction.reply({ content: 'Erro ao salvar dados.', ephemeral: true });

        const id = this.lastID;
        interaction.member.setNickname(`${character_name} | ${id}`).catch(() => {});
        if (config.whitelistedRoleId) interaction.member.roles.add(config.whitelistedRoleId).catch(() => {});
        if (config.initialRoleId) interaction.member.roles.remove(config.initialRoleId).catch(() => {});
        interaction.reply({ content: 'Whitelist concluída com sucesso!', ephemeral: true });
      });
  }
});

client.login(process.env.BOT_TOKEN);